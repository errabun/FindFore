package httphandler

import (
	"encoding/json"
	"errors"
	"net/http"
	"strings"

	"github.com/ericrabun/findfore-go/internal/application/apperr"
)

type loginRequest struct {
	Login    string `json:"login"`
	Email    string `json:"email"`
	Password string `json:"password"`
}

func (h *Handler) CreateSession(w http.ResponseWriter, r *http.Request) {
	var req loginRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		respondError(w, http.StatusBadRequest, "bad_request", "Invalid request body")
		return
	}

	// Support both "login" (new) and "email" (legacy) fields
	login := strings.TrimSpace(req.Login)
	if login == "" {
		login = strings.TrimSpace(req.Email)
	}

	details, token, err := h.sessions.Login(r.Context(), login, req.Password)
	if err != nil {
		respondError(w, http.StatusUnauthorized, "unauthorized", "Invalid email/username or password")
		return
	}

	friends := details.Friends
	if friends == nil {
		friends = []int64{}
	}
	events := details.Events
	if events == nil {
		events = []int64{}
	}

	resp := LoginResponse{
		ID:       details.ID,
		Name:     details.Name,
		Phone:    details.Phone,
		Email:    details.Email,
		Username: details.Username,
		Friends:  friends,
		Events:   events,
		Token:    token,
	}

	respondJSON(w, http.StatusOK, resp)
}

type googleSessionRequest struct {
	Credential string `json:"credential"`
	Username   string `json:"username"`
	Phone      string `json:"phone"`
}

func (h *Handler) CreateGoogleSession(w http.ResponseWriter, r *http.Request) {
	var req googleSessionRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		respondError(w, http.StatusBadRequest, "bad_request", "Invalid request body")
		return
	}

	result, err := h.sessions.LoginWithGoogle(r.Context(), req.Credential, req.Username, req.Phone)
	if err != nil {
		var needs *apperr.UsernameRequired
		if errors.As(err, &needs) {
			respondJSON(w, http.StatusUnprocessableEntity, map[string]any{
				"errors": []ErrorDetail{{Code: "username_required", Message: needs.Error()}},
				"name":   needs.Name,
				"email":  needs.Email,
			})
			return
		}
		var ve *apperr.ValidationError
		if errors.As(err, &ve) {
			respondError(w, http.StatusBadRequest, "validation_error", ve.Message)
			return
		}
		respondError(w, http.StatusUnauthorized, "unauthorized", "Google sign-in failed")
		return
	}

	friends := result.Player.Friends
	if friends == nil {
		friends = []int64{}
	}
	events := result.Player.Events
	if events == nil {
		events = []int64{}
	}
	respondJSON(w, http.StatusOK, LoginResponse{
		ID:       result.Player.ID,
		Name:     result.Player.Name,
		Phone:    result.Player.Phone,
		Email:    result.Player.Email,
		Username: result.Player.Username,
		Friends:  friends,
		Events:   events,
		Token:    result.Token,
	})
}
