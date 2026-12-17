package sessions

import (
	"context"
	"database/sql"
	"errors"
	"fmt"
	"strings"

	"github.com/ericrabun/findfore-go/internal/application/apperr"
	"github.com/ericrabun/findfore-go/internal/domain/entity"
	"github.com/ericrabun/findfore-go/internal/domain/port"
)

type googleAccountStore interface {
	GetByGoogleSub(ctx context.Context, sub string) (*entity.Player, error)
	LinkGoogleSub(ctx context.Context, playerID int64, sub string) error
}

func (s *Service) LoginWithGoogle(ctx context.Context, idToken, username, phone string) (*port.GoogleSignInResult, error) {
	if s.google == nil {
		return nil, fmt.Errorf("google sign-in is not configured")
	}
	store, ok := s.players.(googleAccountStore)
	if !ok {
		return nil, fmt.Errorf("google sign-in is not configured")
	}

	identity, err := s.google.Verify(ctx, idToken)
	if err != nil {
		return nil, err
	}
	email := strings.ToLower(strings.TrimSpace(identity.Email))
	if !identity.EmailVerified || email == "" || identity.Sub == "" {
		return nil, &apperr.ValidationError{Message: "Google account email is not verified"}
	}

	username = strings.TrimSpace(username)
	phone = strings.TrimSpace(phone)
	name := strings.TrimSpace(identity.Name)
	if name == "" {
		name = email
	}

	if player, err := store.GetByGoogleSub(ctx, identity.Sub); err == nil && player != nil {
		details, token, err := s.issueSession(ctx, player)
		if err != nil {
			return nil, err
		}
		return &port.GoogleSignInResult{Player: details, Token: token}, nil
	} else if err != nil && !errors.Is(err, sql.ErrNoRows) {
		return nil, err
	}

	if player, err := s.players.GetByEmail(ctx, email); err == nil && player != nil {
		if player.GoogleSub != "" && player.GoogleSub != identity.Sub {
			return nil, &apperr.ValidationError{Message: "Email has already been taken"}
		}
		if player.GoogleSub == "" {
			if err := store.LinkGoogleSub(ctx, player.ID, identity.Sub); err != nil {
				if errors.Is(err, sql.ErrNoRows) {
					return nil, &apperr.ValidationError{Message: "Email has already been taken"}
				}
				return nil, err
			}
		}
		details, token, err := s.issueSession(ctx, player)
		if err != nil {
			return nil, err
		}
		return &port.GoogleSignInResult{Player: details, Token: token}, nil
	} else if err != nil && !errors.Is(err, sql.ErrNoRows) {
		return nil, err
	}

	if username == "" {
		return nil, &apperr.UsernameRequired{Name: name, Email: email}
	}
	if existing, err := s.players.GetByUsername(ctx, username); err == nil && existing != nil {
		return nil, &apperr.ValidationError{Message: "Username has already been taken"}
	} else if err != nil && !errors.Is(err, sql.ErrNoRows) {
		return nil, err
	}

	created, err := s.players.Create(ctx, entity.Player{
		Name:      name,
		Phone:     phone,
		Email:     email,
		Username:  username,
		GoogleSub: identity.Sub,
	})
	if err != nil {
		return nil, fmt.Errorf("create player: %w", err)
	}
	details, token, err := s.issueSession(ctx, created)
	if err != nil {
		return nil, err
	}
	return &port.GoogleSignInResult{Player: details, Token: token}, nil
}
