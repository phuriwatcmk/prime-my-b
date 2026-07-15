package main

import (
	"encoding/json"
	"fmt"
	"io"
	"log"
	"math"
	"net/http"
	"os"
	"strings"
	"time"

	"github.com/pocketbase/pocketbase"
	"github.com/pocketbase/pocketbase/core"
	"github.com/pocketbase/pocketbase/plugins/migratecmd"

	// Register Go migrations (auto-init via init())
	_ "github.com/fransbell/prime-my-b/server/migrations"
)

// ═══════════════════════════════════════════════════════════════
// LINE Login OAuth2 Flow — PocketBase Custom Auth
// ═══════════════════════════════════════════════════════════════

// LineIDTokenVerification represents the response from LINE's verify endpoint
type LineIDTokenVerification struct {
	Iss     string `json:"iss"`
	Sub     string `json:"sub"`
	Aud     string `json:"aud"`
	Exp     int64  `json:"exp"`
	Iat     int64  `json:"iat"`
	Name    string `json:"name"`
	Picture string `json:"picture"`
	Email   string `json:"email"`
}

type LineAuthRequest struct {
	IDToken     string `json:"idToken"`
	AccessToken string `json:"accessToken"`
}

type LineProfile struct {
	UserID      string `json:"userId"`
	DisplayName string `json:"displayName"`
	PictureURL  string `json:"pictureUrl"`
	StatusMsg   string `json:"statusMessage"`
}

type LineAuthResponse struct {
	Token  string `json:"token"`
	Record struct {
		ID      string `json:"id"`
		Name    string `json:"name"`
		Email   string `json:"email"`
		LineUID string `json:"lineUserId"`
		Role    string `json:"role"`
	} `json:"record"`
}

// ═══════════════════════════════════════════════════════════════
// Loss Reduction — API types
// ═══════════════════════════════════════════════════════════════

type LossSummary struct {
	ActiveZones       int                    `json:"activeZones"`
	TotalCherryKg     float64                `json:"totalCherryKg"`
	GoodLossKg        float64                `json:"goodLossKg"`
	BadLossKg         float64                `json:"badLossKg"`
	LossValueEstimate float64                `json:"lossValueEstimate"`
	LossPreventedKg   float64                `json:"lossPreventedKg"`
	LossPreventedValue float64               `json:"lossPreventedValue"`
	SensorInvestment  float64                `json:"sensorInvestment"`
	ROI               float64                `json:"roi"`
	AlertsByTier      map[string]int         `json:"alertsByTier"`
	LossByStage       []StageLossBreakdown   `json:"lossByStage"`
	LossByCategory    []CategoryLossBreakdown `json:"lossByCategory"`
	RecentAlerts      []map[string]interface{} `json:"recentAlerts"`
	ProcessByType     []map[string]interface{} `json:"processByType"`
}

type StageLossBreakdown struct {
	Stage           string  `json:"stage"`
	StageLabel      string  `json:"stageLabel"`
	InitialWeightKg float64 `json:"initialWeightKg"`
	ExpectedWeightKg float64 `json:"expectedWeightKg"`
	ActualWeightKg  float64 `json:"actualWeightKg"`
	GoodLossKg      float64 `json:"goodLossKg"`
	BadLossKg       float64 `json:"badLossKg"`
	BadLossPercent  float64 `json:"badLossPercent"`
	ValueAtRisk     float64 `json:"valueAtRisk"`
}

type CategoryLossBreakdown struct {
	Category       string `json:"category"`
	CategoryLabel  string `json:"categoryLabel"`
	WeightKg       float64 `json:"weightKg"`
	Value          float64 `json:"value"`
	Count          int     `json:"count"`
	PreventedCount int     `json:"preventedCount"`
}

func main() {
	app := pocketbase.NewWithConfig(pocketbase.Config{
		DefaultDataDir: getEnv("PB_DATA_DIR", "./pb_data"),
	})

	// Register auto-migration plugin
	migratecmd.MustRegister(app, app.RootCmd, migratecmd.Config{
		Dir:         "migrations",
		Automigrate: getEnv("PB_AUTO_MIGRATE", "true") == "true",
	})

	// Register custom API routes
	app.OnServe().BindFunc(func(se *core.ServeEvent) error {
		// ── Health check ──
		se.Router.GET("/api/custom/health", func(e *core.RequestEvent) error {
			return e.JSON(200, map[string]interface{}{
				"ok":      true,
				"version": "0.0.1",
			})
		})

		// ── LINE Login Auth ──
		// POST /api/custom/auth/line
		// Body: { "idToken": "<LINE ID token from LIFF>" }
		// Returns: PocketBase auth token + user record
		se.Router.POST("/api/custom/auth/line", handleLineAuth(app))

		// ── Dashboard Summary (backward compat) ──
		se.Router.GET("/api/custom/dashboard/summary", handleDashboardSummary(app))

		// ── Loss Reduction API ──
		se.Router.GET("/api/custom/loss/summary", handleLossSummaryEndpoint(app))
		se.Router.GET("/api/custom/loss/stages", handleLossStages(app))
		se.Router.GET("/api/custom/loss/events", handleLossEvents(app))
		se.Router.POST("/api/custom/loss/events", handleCreateLossEvent(app))
		se.Router.POST("/api/custom/lots/advance-stage", handleAdvanceStage(app))

		return se.Next()
	})

	// ═══════════════════════════════════════════════════════════
	// Hooks — keep batch latest readings in sync
	// ═══════════════════════════════════════════════════════════

	// When a batch_reading is created, update the parent batch's latest* fields
	// and evaluate 3-tier loss alerts.
	app.OnRecordAfterCreateSuccess("batch_readings").BindFunc(func(e *core.RecordEvent) error {
		record := e.Record
		batchId := record.GetString("batch")
		if batchId == "" {
			return e.Next()
		}

		batchColl, err := app.FindCollectionByNameOrId("batches")
		if err != nil {
			return e.Next()
		}
		batch, err := app.FindRecordById(batchColl, batchId)
		if err != nil {
			return e.Next()
		}

		if ph := record.GetFloat("ph"); ph != 0 {
			batch.Set("latestPh", ph)
		}
		if temp := record.GetFloat("temperature"); temp != 0 {
			batch.Set("latestTemp", temp)
		}
		if weight := record.GetFloat("weight"); weight != 0 {
			batch.Set("latestWeight", weight)
		}
		if co2 := record.GetFloat("co2"); co2 != 0 {
			batch.Set("latestCo2", co2)
		}
		if humidity := record.GetFloat("humidity"); humidity != 0 {
			batch.Set("humidityPercent", humidity)
		}
		if rain := record.GetBool("rainDetected"); rain {
			batch.Set("rainDetected", true)
		}

		if err := app.Save(batch); err != nil {
			log.Printf("Warning: failed to update batch latest readings: %v", err)
		}

		if err := evaluateBatchAlerts(app, batchId); err != nil {
			log.Printf("Warning: failed to evaluate batch alerts: %v", err)
		}

		return e.Next()
	})

	// Re-evaluate alerts when analysis runs
	app.OnRecordAfterCreateSuccess("batch_analysis").BindFunc(func(e *core.RecordEvent) error {
		batchId := e.Record.GetString("batch")
		if err := evaluateBatchAlerts(app, batchId); err != nil {
			log.Printf("Warning: failed to evaluate batch alerts after analysis: %v", err)
		}
		return e.Next()
	})

	// Auto-create loss_event when a Red-tier alert is created
	app.OnRecordAfterCreateSuccess("alerts").BindFunc(func(e *core.RecordEvent) error {
		record := e.Record
		tier := record.GetString("alertTier")
		if tier != "red" {
			return e.Next()
		}

		batchId := record.GetString("batch")
		if batchId == "" {
			return e.Next()
		}

		lossEventsColl, err := app.FindCollectionByNameOrId("loss_events")
		if err != nil {
			return e.Next()
		}

		processingStage := record.GetString("processingStage")
		valueAtRisk := record.GetFloat("valueAtRisk")

		lossEvent := core.NewRecord(lossEventsColl)
		lossEvent.Set("batch", batchId)
		lossEvent.Set("processingStage", processingStage)
		lossEvent.Set("lossCategory", categoryFromAlertType(record.GetString("type")))
		lossEvent.Set("weightLostKg", 0) // estimated later
		lossEvent.Set("valueLost", valueAtRisk)
		lossEvent.Set("detectedBy", record.GetString("sensor"))
		lossEvent.Set("prevented", false)
		lossEvent.Set("alertId", record.Id)
		lossEvent.Set("notes", record.GetString("message"))

		if err := app.Save(lossEvent); err != nil {
			log.Printf("Warning: failed auto-create loss event: %v", err)
		}

		return e.Next()
	})

	if err := app.Start(); err != nil {
		log.Fatal(err)
	}
}

// ═══════════════════════════════════════════════════════════════
// LINE Login Handler
// ═══════════════════════════════════════════════════════════════

func handleLineAuth(app *pocketbase.PocketBase) func(e *core.RequestEvent) error {
	lineClientID := getEnv("LINE_CLIENT_ID", "")

	return func(e *core.RequestEvent) error {
		// Validate LINE_CLIENT_ID is configured
		if lineClientID == "" {
			return e.JSON(500, map[string]string{
				"error": "LINE_CLIENT_ID is not configured on the server",
			})
		}

		// Parse request body
		var req LineAuthRequest
		if err := e.BindBody(&req); err != nil {
			return e.JSON(400, map[string]string{
				"error": "Invalid request body",
			})
		}

		if req.IDToken == "" && req.AccessToken == "" {
			return e.JSON(400, map[string]string{
				"error": "idToken or accessToken is required",
			})
		}

		var lineUID string
		var displayName string
		var pictureURL string
		var email string

		if req.IDToken != "" {
			// ── Path A: Verify ID token with LINE ──
			verification, err := verifyLineIDToken(req.IDToken, lineClientID)
			if err != nil {
				return e.JSON(401, map[string]string{
					"error": fmt.Sprintf("LINE token verification failed: %s", err.Error()),
				})
			}

			// Validate the token was issued for our channel
			if verification.Aud != lineClientID {
				return e.JSON(401, map[string]string{
					"error": "ID token was not issued for this LINE channel",
				})
			}

			// Check token expiration
			if time.Now().Unix() > verification.Exp {
				return e.JSON(401, map[string]string{
					"error": "LINE ID token has expired",
				})
			}

			lineUID = verification.Sub
			displayName = verification.Name
			pictureURL = verification.Picture
			email = verification.Email
		} else {
			// ── Path B: Verify via access token (fallback for external browser) ──
			// In external browser redirect flow, ID token may not be available.
			// Use access token to get user profile from LINE's /v2/profile endpoint.
			profile, err := verifyLineAccessToken(req.AccessToken)
			if err != nil {
				return e.JSON(401, map[string]string{
					"error": fmt.Sprintf("LINE access token verification failed: %s", err.Error()),
				})
			}

			lineUID = profile.UserID
			displayName = profile.DisplayName
			pictureURL = profile.PictureURL
			// email not available via /v2/profile
		}

		// Try to find existing user by lineUserId
		usersCollection, err := app.FindCollectionByNameOrId("users")
		if err != nil {
			return e.JSON(500, map[string]string{
				"error": "Users collection not found",
			})
		}

		// Search for user with this lineUserId
		existingUser, err := app.FindFirstRecordByFilter(
			usersCollection,
			"lineUserId = {:lineUserId}",
			map[string]interface{}{"lineUserId": lineUID},
		)

		var user *core.Record
		if err != nil {
			// User doesn't exist — create new user
			user = core.NewRecord(usersCollection)
			user.Set("lineUserId", lineUID)
			user.Set("name", displayName)
			user.Set("role", "farmer")
			user.Set("email", email)
			if email == "" {
				// Generate a placeholder email for PocketBase (requires unique email)
				user.Set("email", fmt.Sprintf("line_%s@prime-my-brain.local", lineUID))
			}
			user.Set("password", generateRandomPassword())
			user.Set("passwordConfirm", user.GetString("password"))

			if err := app.Save(user); err != nil {
				return e.JSON(500, map[string]string{
					"error": fmt.Sprintf("Failed to create user: %s", err.Error()),
				})
			}
		} else {
			// User exists — update profile info from LINE
			user = existingUser
			user.Set("name", displayName)
			if pictureURL != "" {
				user.Set("avatarUrl", pictureURL)
			}
			if email != "" {
				user.Set("email", email)
			}
			if err := app.Save(user); err != nil {
				// Non-critical — profile update failure shouldn't block login
				log.Printf("Warning: failed to update user profile: %v", err)
			}
		}

		// ── Step 5: Generate PocketBase auth token ──
		token, err := user.NewAuthToken()
		if err != nil {
			return e.JSON(500, map[string]string{
				"error": "Failed to generate auth token",
			})
		}

		// Return auth response
		response := LineAuthResponse{
			Token: token,
		}
		response.Record.ID = user.Id
		response.Record.Name = user.GetString("name")
		response.Record.Email = user.GetString("email")
		response.Record.LineUID = user.GetString("lineUserId")
		response.Record.Role = user.GetString("role")

		return e.JSON(200, response)
	}
}

// ═══════════════════════════════════════════════════════════════
// LINE ID Token Verification
// ═══════════════════════════════════════════════════════════════
// Verifies the ID token by calling LINE's verification endpoint.
// https://developers.line.biz/en/reference/line-login/#verify-id-token

func verifyLineIDToken(idToken, clientID string) (*LineIDTokenVerification, error) {
	// Call LINE's ID token verification endpoint
	verifyURL := "https://api.line.me/oauth2/v2.1/verify"

	payload := strings.NewReader(fmt.Sprintf(
		"id_token=%s&client_id=%s",
		idToken, clientID,
	))

	req, err := http.NewRequest("POST", verifyURL, payload)
	if err != nil {
		return nil, fmt.Errorf("failed to create verification request: %w", err)
	}
	req.Header.Set("Content-Type", "application/x-www-form-urlencoded")

	client := &http.Client{Timeout: 10 * time.Second}
	resp, err := client.Do(req)
	if err != nil {
		return nil, fmt.Errorf("failed to call LINE verification API: %w", err)
	}
	defer resp.Body.Close()

	body, err := io.ReadAll(resp.Body)
	if err != nil {
		return nil, fmt.Errorf("failed to read verification response: %w", err)
	}

	if resp.StatusCode != 200 {
		return nil, fmt.Errorf("LINE verification failed (status %d): %s", resp.StatusCode, string(body))
	}

	var verification LineIDTokenVerification
	if err := json.Unmarshal(body, &verification); err != nil {
		return nil, fmt.Errorf("failed to parse verification response: %w", err)
	}

	return &verification, nil
}

// ═══════════════════════════════════════════════════════════════
// LINE Access Token Verification (fallback for external browser flow)
// ═══════════════════════════════════════════════════════════════
// Uses the access token to fetch user profile from LINE.
// https://developers.line.biz/en/reference/line-login/#get-user-profile

func verifyLineAccessToken(accessToken string) (*LineProfile, error) {
	profileURL := "https://api.line.me/v2/profile"

	req, err := http.NewRequest("GET", profileURL, nil)
	if err != nil {
		return nil, fmt.Errorf("failed to create profile request: %w", err)
	}
	req.Header.Set("Authorization", "Bearer "+accessToken)

	client := &http.Client{Timeout: 10 * time.Second}
	resp, err := client.Do(req)
	if err != nil {
		return nil, fmt.Errorf("failed to call LINE profile API: %w", err)
	}
	defer resp.Body.Close()

	body, err := io.ReadAll(resp.Body)
	if err != nil {
		return nil, fmt.Errorf("failed to read profile response: %w", err)
	}

	if resp.StatusCode != 200 {
		return nil, fmt.Errorf("LINE profile request failed (status %d): %s", resp.StatusCode, string(body))
	}

	var profile LineProfile
	if err := json.Unmarshal(body, &profile); err != nil {
		return nil, fmt.Errorf("failed to parse profile response: %w", err)
	}

	if profile.UserID == "" {
		return nil, fmt.Errorf("LINE profile returned empty userId")
	}

	return &profile, nil
}

// ═══════════════════════════════════════════════════════════════
// Dashboard Summary Handler
// ═══════════════════════════════════════════════════════════════
// GET /api/custom/dashboard/summary
// Returns aggregated stats for the fermentation dashboard.

func handleDashboardSummary(app *pocketbase.PocketBase) func(e *core.RequestEvent) error {
	return func(e *core.RequestEvent) error {
		batchesColl, err := app.FindCollectionByNameOrId("batches")
		if err != nil {
			return e.JSON(500, map[string]string{"error": "batches collection not found"})
		}

		alertsColl, err := app.FindCollectionByNameOrId("alerts")
		if err != nil {
			return e.JSON(500, map[string]string{"error": "alerts collection not found"})
		}

		// Count by status
		allBatches, _ := app.FindRecordsByFilter(batchesColl, "1=1", "-startedAt", 0, 0)
		activeBatches := 0
		completedBatches := 0
		var totalScore float64
		scoreCount := 0

		processMap := map[string]int{}

		for _, b := range allBatches {
			switch b.GetString("status") {
			case "active":
				activeBatches++
			case "completed":
				completedBatches++
			}
			if s := b.GetFloat("predictedScore"); s > 0 {
				totalScore += s
				scoreCount++
			}
			pt := b.GetString("processType")
			if pt != "" {
				processMap[pt]++
			}
		}

		var avgScore *float64
		if scoreCount > 0 {
			v := totalScore / float64(scoreCount)
			avgScore = &v
		}

		// Unacknowledged alerts
		unackAlerts, _ := app.FindRecordsByFilter(alertsColl, "resolved=false", "-created", 0, 0)
		unackCount := len(unackAlerts)

		// Recent alerts (last 5)
		recentAlertsRaw, _ := app.FindRecordsByFilter(alertsColl, "resolved=false", "-created", 5, 0)
		recentAlerts := make([]map[string]interface{}, 0, len(recentAlertsRaw))
		for _, a := range recentAlertsRaw {
			recentAlerts = append(recentAlerts, map[string]interface{}{
				"id":        a.Id,
				"type":      a.GetString("type"),
				"severity":  a.GetString("severity"),
				"message":   a.GetString("message"),
				"resolved":  a.GetBool("resolved"),
				"created":   a.GetString("created"),
			})
		}

		// Process breakdown
		processByType := make([]map[string]interface{}, 0)
		for pt, count := range processMap {
			processByType = append(processByType, map[string]interface{}{
				"processType": pt,
				"count":      count,
			})
		}

		result := map[string]interface{}{
			"activeBatches":        activeBatches,
			"completedBatches":     completedBatches,
			"unacknowledgedAlerts": unackCount,
			"recentAlerts":         recentAlerts,
			"processByType":        processByType,
		}
		if avgScore != nil {
			result["avgPredictedScore"] = *avgScore
		}

		return e.JSON(200, result)
	}
}

// ═══════════════════════════════════════════════════════════════
// Loss Reduction API Handlers
// ═══════════════════════════════════════════════════════════════

// GET /api/custom/loss/summary
func handleLossSummaryEndpoint(app *pocketbase.PocketBase) func(e *core.RequestEvent) error {
	return func(e *core.RequestEvent) error {
		batchesColl, err := app.FindCollectionByNameOrId("batches")
		if err != nil {
			return e.JSON(500, map[string]string{"error": "batches collection not found"})
		}

		alertsColl, err := app.FindCollectionByNameOrId("alerts")
		if err != nil {
			return e.JSON(500, map[string]string{"error": "alerts collection not found"})
		}

		allBatches, _ := app.FindRecordsByFilter(batchesColl, "1=1", "-startedAt", 0, 0)

		activeZones := 0
		var totalCherryKg, goodLossKg, badLossKg, lossValueEstimate float64
		processMap := map[string]int{}

		for _, b := range allBatches {
			if b.GetString("status") == "active" {
				activeZones++
			}
			if w := b.GetFloat("initialWeightKg"); w > 0 {
				totalCherryKg += w
			}
			if gl := b.GetFloat("goodLossKg"); gl > 0 {
				goodLossKg += gl
			}
			if bl := b.GetFloat("badLossKg"); bl > 0 {
				badLossKg += bl
			}
			if lv := b.GetFloat("lossValueEstimate"); lv > 0 {
				lossValueEstimate += lv
			}
			pt := b.GetString("processType")
			if pt != "" {
				processMap[pt]++
			}
		}

		// Loss prevented from loss_events
		lossEventsColl, _ := app.FindCollectionByNameOrId("loss_events")
		var lossPreventedKg, lossPreventedValue float64
		if lossEventsColl != nil {
			prevented, _ := app.FindRecordsByFilter(lossEventsColl, "prevented=true", "-created", 0, 0)
			for _, le := range prevented {
				lossPreventedKg += le.GetFloat("weightLostKg")
				lossPreventedValue += le.GetFloat("valueLost")
			}
		}

		// Sensor investment (estimated at $50 per active zone)
		sensorInvestment := float64(activeZones) * 50.0

		// ROI
		var roi float64
		if sensorInvestment > 0 {
			roi = math.Round((lossPreventedValue-sensorInvestment)/sensorInvestment*10000) / 100
		}

		// Alerts by tier
		tierMap := map[string]int{"green": 0, "yellow": 0, "red": 0}
		unresolved, _ := app.FindRecordsByFilter(alertsColl, "resolved=false", "-created", 0, 0)
		for _, a := range unresolved {
			t := a.GetString("alertTier")
			if t != "" {
				tierMap[t]++
			}
		}

		// Loss by stage
		stageBreakdowns := buildStageBreakdowns(app, allBatches)

		// Loss by category
		categoryBreakdowns := buildCategoryBreakdowns(app)

		// Recent alerts
		recentAlertsRaw, _ := app.FindRecordsByFilter(alertsColl, "resolved=false", "-created", 5, 0)
		recentAlerts := make([]map[string]interface{}, 0, len(recentAlertsRaw))
		for _, a := range recentAlertsRaw {
			recentAlerts = append(recentAlerts, map[string]interface{}{
				"id":               a.Id,
				"type":             a.GetString("type"),
				"severity":         a.GetString("severity"),
				"alertTier":        a.GetString("alertTier"),
				"message":          a.GetString("message"),
				"responseProtocol": a.GetString("responseProtocol"),
				"processingStage":  a.GetString("processingStage"),
				"valueAtRisk":      a.GetFloat("valueAtRisk"),
				"resolved":         a.GetBool("resolved"),
				"created":          a.GetString("created"),
			})
		}

		// Process breakdown
		processByType := make([]map[string]interface{}, 0)
		for pt, count := range processMap {
			processByType = append(processByType, map[string]interface{}{
				"processType": pt,
				"count":       count,
			})
		}

		summary := LossSummary{
			ActiveZones:        activeZones,
			TotalCherryKg:      math.Round(totalCherryKg*100) / 100,
			GoodLossKg:         math.Round(goodLossKg*100) / 100,
			BadLossKg:          math.Round(badLossKg*100) / 100,
			LossValueEstimate:  math.Round(lossValueEstimate*100) / 100,
			LossPreventedKg:    math.Round(lossPreventedKg*100) / 100,
			LossPreventedValue: math.Round(lossPreventedValue*100) / 100,
			SensorInvestment:   math.Round(sensorInvestment*100) / 100,
			ROI:                roi,
			AlertsByTier:       tierMap,
			LossByStage:        stageBreakdowns,
			LossByCategory:     categoryBreakdowns,
			RecentAlerts:       recentAlerts,
			ProcessByType:      processByType,
		}

		return e.JSON(200, summary)
	}
}

// GET /api/custom/loss/stages
func handleLossStages(app *pocketbase.PocketBase) func(e *core.RequestEvent) error {
	return func(e *core.RequestEvent) error {
		batchesColl, err := app.FindCollectionByNameOrId("batches")
		if err != nil {
			return e.JSON(500, map[string]string{"error": "batches collection not found"})
		}

		allBatches, _ := app.FindRecordsByFilter(batchesColl, "1=1", "-startedAt", 0, 0)
		breakdowns := buildStageBreakdowns(app, allBatches)
		return e.JSON(200, breakdowns)
	}
}

// GET /api/custom/loss/events
func handleLossEvents(app *pocketbase.PocketBase) func(e *core.RequestEvent) error {
	return func(e *core.RequestEvent) error {
		lossEventsColl, err := app.FindCollectionByNameOrId("loss_events")
		if err != nil {
			return e.JSON(200, []interface{}{})
		}

		events, _ := app.FindRecordsByFilter(lossEventsColl, "1=1", "-created", 100, 0)

		result := make([]map[string]interface{}, 0, len(events))
		for _, ev := range events {
			result = append(result, map[string]interface{}{
				"id":              ev.Id,
				"batch":           ev.GetString("batch"),
				"processingStage": ev.GetString("processingStage"),
				"lossCategory":    ev.GetString("lossCategory"),
				"weightLostKg":    ev.GetFloat("weightLostKg"),
				"valueLost":       ev.GetFloat("valueLost"),
				"detectedBy":      ev.GetString("detectedBy"),
				"prevented":       ev.GetBool("prevented"),
				"alertId":         ev.GetString("alertId"),
				"notes":           ev.GetString("notes"),
				"created":         ev.GetString("created"),
			})
		}

		return e.JSON(200, result)
	}
}

// POST /api/custom/loss/events
func handleCreateLossEvent(app *pocketbase.PocketBase) func(e *core.RequestEvent) error {
	return func(e *core.RequestEvent) error {
		type createRequest struct {
			Batch           string  `json:"batch"`
			ProcessingStage string  `json:"processingStage"`
			LossCategory    string  `json:"lossCategory"`
			WeightLostKg    float64 `json:"weightLostKg"`
			ValueLost       float64 `json:"valueLost"`
			Notes           string  `json:"notes"`
		}

		var req createRequest
		if err := e.BindBody(&req); err != nil {
			return e.JSON(400, map[string]string{"error": "invalid request body"})
		}

		lossEventsColl, err := app.FindCollectionByNameOrId("loss_events")
		if err != nil {
			return e.JSON(500, map[string]string{"error": "loss_events collection not found"})
		}

		record := core.NewRecord(lossEventsColl)
		record.Set("batch", req.Batch)
		record.Set("processingStage", req.ProcessingStage)
		record.Set("lossCategory", req.LossCategory)
		record.Set("weightLostKg", req.WeightLostKg)
		record.Set("valueLost", req.ValueLost)
		record.Set("prevented", false)
		record.Set("notes", req.Notes)

		if err := app.Save(record); err != nil {
			return e.JSON(500, map[string]string{"error": err.Error()})
		}

		return e.JSON(201, map[string]interface{}{
			"id":      record.Id,
			"created": record.GetString("created"),
		})
	}
}

// ═══════════════════════════════════════════════════════════════
// Process Tracker — Stage Advancement
// ═══════════════════════════════════════════════════════════════

// POST /api/custom/lots/advance-stage
// Atomically advances a lot to the next processing stage, records the weight,
// computes good/bad loss, and updates aggregate loss fields.
func handleAdvanceStage(app *pocketbase.PocketBase) func(e *core.RequestEvent) error {
	return func(e *core.RequestEvent) error {
		type advanceRequest struct {
			LotID     string  `json:"lotId"`
			FromStage string  `json:"fromStage"`
			ToStage   string  `json:"toStage"`
			WeightKg  float64 `json:"weightKg"`
		}

		var req advanceRequest
		if err := e.BindBody(&req); err != nil {
			return e.JSON(400, map[string]string{"error": "invalid request body"})
		}

		if req.LotID == "" || req.WeightKg <= 0 {
			return e.JSON(400, map[string]string{"error": "lotId and positive weightKg required"})
		}

		batchColl, err := app.FindCollectionByNameOrId("batches")
		if err != nil {
			return e.JSON(500, map[string]string{"error": "batches collection not found"})
		}

		lot, err := app.FindRecordById(batchColl, req.LotID)
		if err != nil {
			return e.JSON(404, map[string]string{"error": "lot not found"})
		}

		initialWeight := lot.GetFloat("initialWeightKg")
		processType := lot.GetString("processType")
		pricePerKg := lot.GetFloat("pricePerKg")

		// Compute expected weight at this stage
		expectedKg := initialWeight * expectedRetention(req.FromStage, processType)

		// Classify loss
		var goodLossKg, badLossKg float64
		if req.WeightKg < expectedKg {
			totalLoss := expectedKg - req.WeightKg
			acceptableDeviation := expectedKg * 0.05
			badLossKg = totalLoss - acceptableDeviation
			if badLossKg < 0 {
				badLossKg = 0
			}
			goodLossKg = totalLoss - badLossKg
		}

		// Update lot fields
		lot.Set("processingStage", req.ToStage)
		lot.Set("latestWeight", req.WeightKg)
		lot.Set("stageStartedAt", time.Now().UTC().Format(time.RFC3339))

		// Accumulate loss
		prevGood := lot.GetFloat("goodLossKg")
		prevBad := lot.GetFloat("badLossKg")
		lot.Set("goodLossKg", prevGood+goodLossKg)
		lot.Set("badLossKg", prevBad+badLossKg)

		// Value at risk estimate (green bean yield ≈ 15% of cherry weight)
		if pricePerKg > 0 && badLossKg > 0 {
			lot.Set("lossValueEstimate", (prevBad+badLossKg)*pricePerKg*0.15)
		}

		if err := app.Save(lot); err != nil {
			return e.JSON(500, map[string]string{"error": err.Error()})
		}

		result := map[string]interface{}{
			"lotId":       req.LotID,
			"fromStage":   req.FromStage,
			"toStage":     req.ToStage,
			"weightKg":    req.WeightKg,
			"expectedKg":  expectedKg,
			"goodLossKg":  goodLossKg,
			"badLossKg":   badLossKg,
		}

		return e.JSON(200, result)
	}
}

// ═══════════════════════════════════════════════════════════════
// Loss Reduction Helpers
// ═══════════════════════════════════════════════════════════════

func buildStageBreakdowns(_ core.App, batches []*core.Record) []StageLossBreakdown {
	stageOrder := []string{
		"cherry_reception", "depulping", "fermentation",
		"washing", "drying", "stabilization", "hulling", "storage",
	}
	stageLabels := map[string]string{
		"cherry_reception": "Cherry Reception", "depulping": "Depulping",
		"fermentation": "Fermentation", "washing": "Washing",
		"drying": "Drying", "stabilization": "Stabilization",
		"hulling": "Hulling", "storage": "Storage",
	}

	// Aggregate by stage
	type agg struct {
		initial, expected, actual, goodLoss, badLoss float64
		count                                          int
	}
	stageAgg := map[string]*agg{}
	for _, s := range stageOrder {
		stageAgg[s] = &agg{}
	}

	for _, b := range batches {
		stage := b.GetString("processingStage")
		if stage == "" {
			stage = "drying"
		}
		sa, ok := stageAgg[stage]
		if !ok {
			sa = &agg{}
			stageAgg[stage] = sa
		}

		if w := b.GetFloat("initialWeightKg"); w > 0 {
			sa.initial += w
		}
		if w := b.GetFloat("latestWeight"); w > 0 {
			sa.actual += w
		}
		if gl := b.GetFloat("goodLossKg"); gl > 0 {
			sa.goodLoss += gl
		}
		if bl := b.GetFloat("badLossKg"); bl > 0 {
			sa.badLoss += bl
		}
		sa.count++
	}

	var result []StageLossBreakdown
	for _, stage := range stageOrder {
		sa := stageAgg[stage]
		if sa.count == 0 {
			continue
		}

		// Expected weight: use first batch's processType to look up retention
		expectedWeight := sa.initial * 0.5 // placeholder
		if sa.initial > 0 && sa.count > 0 {
			// Find first batch at this stage for expected retention
			for _, b := range batches {
				if b.GetString("processingStage") == stage {
					pt := b.GetString("processType")
					ret := expectedRetention(stage, pt)
					expectedWeight = sa.initial * ret
					break
				}
			}
		}

		badLossPct := 0.0
		if expectedWeight > 0 {
			badLossPct = math.Round(sa.badLoss/expectedWeight*1000) / 10
		}

		pricePerKg := 4.50 // default specialty price
		for _, b := range batches {
			if p := b.GetFloat("pricePerKg"); p > 0 {
				pricePerKg = p
				break
			}
		}
		valueAtRisk := math.Round(sa.badLoss*pricePerKg*100) / 100

		result = append(result, StageLossBreakdown{
			Stage:            stage,
			StageLabel:       stageLabels[stage],
			InitialWeightKg:  math.Round(sa.initial*100) / 100,
			ExpectedWeightKg: math.Round(expectedWeight*100) / 100,
			ActualWeightKg:   math.Round(sa.actual*100) / 100,
			GoodLossKg:       math.Round(sa.goodLoss*100) / 100,
			BadLossKg:        math.Round(sa.badLoss*100) / 100,
			BadLossPercent:   badLossPct,
			ValueAtRisk:      valueAtRisk,
		})
	}

	return result
}

func buildCategoryBreakdowns(app core.App) []CategoryLossBreakdown {
	categoryLabels := map[string]string{
		"mold": "Mold Growth", "over_ferment": "Over-Fermentation",
		"under_dry": "Under-Drying", "case_hardening": "Case Hardening",
		"re_wetting": "Re-Wetting", "insect": "Insect Damage",
		"OTA_risk": "OTA Contamination", "cherry_souring": "Cherry Souring",
		"physical_damage": "Physical Damage", "other": "Other",
	}

	lossEventsColl, err := app.FindCollectionByNameOrId("loss_events")
	if err != nil {
		return nil
	}

	events, _ := app.FindRecordsByFilter(lossEventsColl, "1=1", "-created", 0, 0)

	type catAgg struct {
		weight, value float64
		count, preventedCount int
	}
	catMap := map[string]*catAgg{}

	for _, ev := range events {
		cat := ev.GetString("lossCategory")
		if cat == "" {
			cat = "other"
		}
		ca, ok := catMap[cat]
		if !ok {
			ca = &catAgg{}
			catMap[cat] = ca
		}
		ca.weight += ev.GetFloat("weightLostKg")
		ca.value += ev.GetFloat("valueLost")
		ca.count++
		if ev.GetBool("prevented") {
			ca.preventedCount++
		}
	}

	var result []CategoryLossBreakdown
	for cat, ca := range catMap {
		result = append(result, CategoryLossBreakdown{
			Category:       cat,
			CategoryLabel:  categoryLabels[cat],
			WeightKg:       math.Round(ca.weight*100) / 100,
			Value:          math.Round(ca.value*100) / 100,
			Count:          ca.count,
			PreventedCount: ca.preventedCount,
		})
	}

	return result
}

func categoryFromAlertType(alertType string) string {
	mapping := map[string]string{
		"cherry_delayed":           "cherry_souring",
		"cherry_pile_hot":          "cherry_souring",
		"cherry_pile_warm":         "cherry_souring",
		"ph_critical_low":          "over_ferment",
		"ph_dropped":               "over_ferment",
		"ph_stalled":               "other",
		"fermentation_hot":         "over_ferment",
		"fermentation_warm":        "over_ferment",
		"fermentation_cold":        "other",
		"co2_critical":             "other",
		"co2_high":                 "other",
		"rain_detected":            "re_wetting",
		"drying_humidity_high":     "mold",
		"drying_humidity_elevated": "mold",
		"drying_too_hot":           "case_hardening",
		"drying_warm":              "case_hardening",
		"storage_ota_risk":         "OTA_risk",
		"storage_conditions_elevated": "OTA_risk",
		"storage_condensation":     "mold",
		"weight_loss_critical":     "other",
		"weight_loss_significant":  "other",
		"weight_loss_elevated":     "other",
	}
	if cat, ok := mapping[alertType]; ok {
		return cat
	}
	return "other"
}

// ═══════════════════════════════════════════════════════════════
// Utility Functions
// ═══════════════════════════════════════════════════════════════

func getEnv(key, defaultValue string) string {
	if value, exists := os.LookupEnv(key); exists {
		return value
	}
	return defaultValue
}

// generateRandomPassword creates a random password for LINE-only users.
// These users never use password login — they always auth via LINE.
// The password is set to satisfy PocketBase's user model requirement.
func generateRandomPassword() string {
	const charset = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!@#$%"
	b := make([]byte, 32)
	for i := range b {
		b[i] = charset[time.Now().UnixNano()%int64(len(charset))]
	}
	return string(b)
}
