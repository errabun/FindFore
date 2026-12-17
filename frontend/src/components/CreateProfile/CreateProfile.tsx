import { useEffect, useState } from 'react';
import { authAdapter } from '../../adapters/api/authAdapter';
import { ApiError } from '../../adapters/api/httpClient';
import type { LoginResponse } from '../../domain/auth/types';
import { Paper, TextInput, PasswordInput, Button, Title, Stack, Text, Center, Divider, Box } from '@mantine/core';
import { GiGolfTee } from 'react-icons/gi';
import { useLocation, useNavigate } from 'react-router-dom';
import GoogleContinue from '../GoogleContinue/GoogleContinue';

interface GoogleDraft {
  credential: string;
  name: string;
  email: string;
}

interface CreateProfileProps {
  onSession: (session: LoginResponse) => void;
}

function CreateProfile({ onSession }: CreateProfileProps) {
  const navigate = useNavigate();
  const location = useLocation();
  const google = (location.state as { google?: GoogleDraft } | null)?.google;
  const [name, setName] = useState(google?.name ?? '');
  const [userName, setUserName] = useState('');
  const [password, setPassword] = useState('');
  const [passwordConfirm, setPasswordConfirm] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState(google?.email ?? '');
  const [formError, setFormError] = useState('');

  useEffect(() => {
    if (!google) {
      return;
    }
    setName(google.name);
    setEmail(google.email);
  }, [google]);

  const finishGoogle = (credential: string, usernameValue: string, phoneValue: string) => {
    authAdapter
      .signInWithGoogle(credential, usernameValue, phoneValue)
      .then((result) => {
        if (result.kind === 'username_required') {
          navigate('/create-profile', {
            replace: true,
            state: { google: { credential, name: result.name, email: result.email } },
          });
          return;
        }
        onSession(result.session);
        navigate('/dashboard', { replace: true });
      })
      .catch((err) => {
        setFormError(err instanceof ApiError ? err.message : 'Unable to create new profile, please try again!');
      });
  };

  const submitProfile = () => {
    setFormError('');
    if (google) {
      if (!userName.trim()) {
        setFormError('Choose a username to finish your profile.');
        return;
      }
      finishGoogle(google.credential, userName.trim(), phone);
      return;
    }
    if (password !== passwordConfirm) {
      setFormError('Passwords do not match, please try again!');
      return;
    }
    if (password.length < 8) {
      setFormError('Password must be at least 8 characters');
      return;
    }
    authAdapter
      .createProfile(name, phone, email, userName, password, passwordConfirm)
      .then(() => navigate('/login', { replace: true }))
      .catch((err) => {
        if (err instanceof ApiError) {
          setFormError(err.message);
          return;
        }
        setFormError('Unable to create new profile, please try again!');
      });
  };

  return (
    <Center style={{ minHeight: 'calc(100vh - 64px)' }} p='md'>
      <Paper shadow='lg' p='xl' maw={420} w='100%'>
        <form onSubmit={(e) => e.preventDefault()}>
          <Stack align='center' gap='xs' mb='xl'>
            <Box style={{ color: 'var(--ff-link)', fontSize: '2.5rem' }}>
              <GiGolfTee />
            </Box>
            <Title order={2} ta='center' style={{ color: 'var(--ff-heading)' }}>
              {google ? 'Claim your handle' : 'Create your profile'}
            </Title>
            <Text c='dimmed' size='sm' ta='center'>
              {google ? 'Google already has your name and email.' : 'Join with email, or continue with Google.'}
            </Text>
          </Stack>

          <Stack gap='md'>
            {formError && (
              <Text c='red.6' size='sm' ta='center'>
                {formError}
              </Text>
            )}
            {!google && <GoogleContinue onCredential={(credential) => finishGoogle(credential, '', '')} />}
            <Text fw={600} size='sm' style={{ color: 'var(--ff-label)' }}>Personal Info</Text>
            <TextInput
              label='Full Name'
              id='name'
              name='name'
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder='Alex Rivera'
              readOnly={Boolean(google)}
              required
            />
            <TextInput
              label='Phone'
              description='Optional'
              type='tel'
              id='phone'
              name='phone'
              placeholder='123-456-7890'
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
            />
            <TextInput
              label='Email'
              id='email'
              name='email'
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder='alex@email.com'
              readOnly={Boolean(google)}
              required
            />

            <Divider my='xs' color='sand.2' />

            <Text fw={600} size='sm' style={{ color: 'var(--ff-label)' }}>Account</Text>
            <TextInput
              label='Username'
              id='userName'
              name='userName'
              value={userName}
              onChange={(e) => setUserName(e.target.value)}
              placeholder='golfer1234'
              required
            />
            {!google && (
              <>
                <PasswordInput
                  label='Password'
                  description='At least 8 characters'
                  id='password'
                  name='password'
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete='new-password'
                  required
                />
                <PasswordInput
                  label='Confirm Password'
                  id='passwordConfirm'
                  name='passwordConfirm'
                  value={passwordConfirm}
                  onChange={(e) => setPasswordConfirm(e.target.value)}
                  autoComplete='new-password'
                  required
                />
              </>
            )}
            <Button
              color='forest'
              size='md'
              onClick={submitProfile}
              fullWidth
              mt='sm'
              className='form-submit'
            >
              Create Profile
            </Button>
            <Button
              variant='subtle'
              color='forest'
              size='sm'
              onClick={() => navigate('/login')}
              fullWidth
            >
              Back to Login
            </Button>
          </Stack>
        </form>
      </Paper>
    </Center>
  );
}

export default CreateProfile;
