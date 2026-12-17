package sessions_test

import (
	"context"
	"testing"

	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"

	"github.com/ericrabun/findfore-go/internal/application/apperr"
	"github.com/ericrabun/findfore-go/internal/application/sessions"
	"github.com/ericrabun/findfore-go/internal/auth"
	"github.com/ericrabun/findfore-go/internal/domain/entity"
	"github.com/ericrabun/findfore-go/internal/domain/port"
)

type fakeGoogle struct {
	identity port.GoogleIdentity
	err      error
}

func (f fakeGoogle) Verify(context.Context, string) (port.GoogleIdentity, error) {
	return f.identity, f.err
}

func TestGoogleSignInAsksForUsername(t *testing.T) {
	svc := sessions.NewService(newFakePlayerRepo(), newFakeFriendshipRepo(), "test-secret", fakeGoogle{
		identity: port.GoogleIdentity{Sub: "sub-1", Email: "Alex@Gmail.com", Name: "Alex Rivera", EmailVerified: true},
	})

	_, err := svc.LoginWithGoogle(context.Background(), "token", "", "")
	var needs *apperr.UsernameRequired
	require.ErrorAs(t, err, &needs)
	assert.Equal(t, "Alex Rivera", needs.Name)
	assert.Equal(t, "alex@gmail.com", needs.Email)
}

func TestGoogleSignInCreatesPlayerWithoutPassword(t *testing.T) {
	repo := newFakePlayerRepo()
	svc := sessions.NewService(repo, newFakeFriendshipRepo(), "test-secret", fakeGoogle{
		identity: port.GoogleIdentity{Sub: "sub-1", Email: "alex@gmail.com", Name: "Alex Rivera", EmailVerified: true},
	})

	result, err := svc.LoginWithGoogle(context.Background(), "token", "alexrivera", "")
	require.NoError(t, err)
	require.NotEmpty(t, result.Token)
	assert.Equal(t, "alexrivera", result.Player.Username)

	_, _, err = svc.Login(context.Background(), "alex@gmail.com", "password1")
	require.Error(t, err)
}

func TestGoogleSignInLinksExistingEmail(t *testing.T) {
	repo := newFakePlayerRepo()
	hash, err := auth.HashPassword("password1")
	require.NoError(t, err)
	repo.byID[3] = &entity.Player{ID: 3, Name: "Alex", Email: "alex@gmail.com", Username: "alex", PasswordDigest: hash}
	repo.byEmail["alex@gmail.com"] = repo.byID[3]
	svc := sessions.NewService(repo, newFakeFriendshipRepo(), "test-secret", fakeGoogle{
		identity: port.GoogleIdentity{Sub: "sub-9", Email: "alex@gmail.com", Name: "Alex Rivera", EmailVerified: true},
	})

	result, err := svc.LoginWithGoogle(context.Background(), "token", "", "")
	require.NoError(t, err)
	assert.Equal(t, int64(3), result.Player.ID)
	assert.Equal(t, "sub-9", repo.byID[3].GoogleSub)

	again, err := svc.LoginWithGoogle(context.Background(), "token", "", "")
	require.NoError(t, err)
	assert.Equal(t, int64(3), again.Player.ID)
}

func TestGoogleSignInRejectsUnverifiedEmail(t *testing.T) {
	svc := sessions.NewService(newFakePlayerRepo(), newFakeFriendshipRepo(), "test-secret", fakeGoogle{
		identity: port.GoogleIdentity{Sub: "sub-1", Email: "alex@gmail.com", EmailVerified: false},
	})
	_, err := svc.LoginWithGoogle(context.Background(), "token", "alex", "")
	var ve *apperr.ValidationError
	require.ErrorAs(t, err, &ve)
	assert.Contains(t, ve.Message, "not verified")
}
