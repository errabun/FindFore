import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Box, Button, Container, Group, SimpleGrid, Stack, Text, Title } from '@mantine/core';
import { GiGolfTee } from 'react-icons/gi';
import { FiCalendar, FiMessageCircle, FiUsers } from 'react-icons/fi';
import { authAdapter } from '../../adapters/api/authAdapter';
import { ApiError } from '../../adapters/api/httpClient';
import type { LoginResponse } from '../../domain/auth/types';
import GoogleContinue from '../GoogleContinue/GoogleContinue';
import golfer from '../../assets/landing/golfer.jpg';
import putt from '../../assets/landing/putt.jpg';
import styles from './Landing.module.css';

interface LandingProps {
  onSession: (session: LoginResponse) => void;
}

const steps = [
  { title: 'Say you need a player', body: 'Post the time to your group, or leave a spot open.' },
  { title: 'Someone joins', body: 'A friend, or a golfer nearby, takes the open spot.' },
  { title: 'The group confirms', body: 'Chat on the round so everyone knows the plan.' },
  { title: 'The round stays', body: 'It lives on your profile with the people you played.' },
];

const benefits = [
  { icon: FiUsers, title: 'People', body: 'Friends, groups, and a feed for the golfers you actually play with.' },
  { icon: FiCalendar, title: 'Tee times', body: 'Private invites or an open spot. Accept, decline, or join from the app.' },
  { icon: FiMessageCircle, title: 'Groups', body: 'A standing foursome or a club chat that is not another text thread.' },
  { icon: GiGolfTee, title: 'Your profile', body: 'A handle and the rounds that start to add up as your golf identity.' },
];

function Landing({ onSession }: LandingProps) {
  const navigate = useNavigate();
  const [error, setError] = useState('');

  const continueWithGoogle = (credential: string) => {
    setError('');
    authAdapter
      .signInWithGoogle(credential)
      .then((result) => {
        if (result.kind === 'username_required') {
          navigate('/create-profile', {
            state: { google: { credential, name: result.name, email: result.email } },
          });
          return;
        }
        onSession(result.session);
        navigate('/dashboard', { replace: true });
      })
      .catch((err) => {
        setError(err instanceof ApiError ? err.message : 'Google sign-in failed. Try email instead.');
      });
  };

  return (
    <Box className={styles.page}>
      <Box component="header" className={styles.nav}>
        <Container size="xl">
          <Group justify="space-between">
            <Group gap="xs">
              <GiGolfTee size={28} color="var(--ff-accent)" aria-hidden />
              <Text fw={700} size="xl">FindFore</Text>
            </Group>
            <Button component={Link} to="/login" variant="subtle" color="sand" c="sand.0" size="md">
              Sign in
            </Button>
          </Group>
        </Container>
      </Box>

      <section className={styles.hero}>
        <div className={styles.copy}>
          <div className={styles.copyInner}>
            <Text className={styles.kicker}>For the people you play with</Text>
            <Title order={1} className={styles.heroTitle}>
              Your golf life,
              <span className={styles.heroAccent}>in one place</span>
            </Title>
            <Text className={styles.lede}>
              Find a player, lock the tee time, and keep the group together. The round starts here, and it stays here after you walk off the 18th.
            </Text>
            {error && (
              <Text c="red.3" role="alert" mt="md">{error}</Text>
            )}
            <Group className={styles.actions} gap="sm">
              <GoogleContinue onCredential={continueWithGoogle} />
              <Button component={Link} to="/create-profile" size="lg" variant="outline" color="sand" c="sand.0">
                Join with email
              </Button>
            </Group>
          </div>
        </div>
        <div className={styles.visual}>
          <div className={styles.golferFrame}>
            <img
              src={golfer}
              alt="A golfer in a lime shirt finishing a drive on a bright fairway"
              className={styles.golfer}
              fetchPriority="high"
            />
          </div>
          <Box className={styles.spot} p="md">
            <Text className={styles.spotLabel}>Open spot</Text>
            <Title order={2} c="forest.9" mt={4}>Need one more</Title>
            <Text c="forest.8" mt={4}>Castle Pines · Saturday 8:12 AM</Text>
            <Group mt="md" gap="xs" aria-label="Players already in">
              {['AR', 'JL', 'SM'].map((initials) => (
                <span key={initials} className={styles.player}>{initials}</span>
              ))}
              <span className={styles.openSpot}>+1</span>
            </Group>
            <Text mt="md" c="forest.8">Alex posted this to the group. One spot is still open.</Text>
          </Box>
        </div>
      </section>

      <Container size="lg" className={styles.section}>
        <Title order={2} className={styles.sectionTitle}>How a round comes together</Title>
        <SimpleGrid cols={{ base: 1, sm: 2, lg: 4 }} mt="xl" spacing="lg">
          {steps.map((step, index) => (
            <Stack key={step.title} gap={6}>
              <span className={styles.stepNum}>{index + 1}</span>
              <Text fw={700} mt="xs">{step.title}</Text>
              <Text c="forest.8">{step.body}</Text>
            </Stack>
          ))}
        </SimpleGrid>
      </Container>

      <Box bg="sand.1">
        <Container size="lg" className={styles.section}>
          <Title order={2} className={styles.sectionTitle}>What you get</Title>
          <SimpleGrid cols={{ base: 1, sm: 2 }} mt="xl" spacing="xl">
            {benefits.map((benefit) => {
              const Icon = benefit.icon;
              return (
                <div key={benefit.title} className={styles.benefit}>
                  <span className={styles.benefitIcon}>
                    <Icon size={22} aria-hidden />
                  </span>
                  <div>
                    <Text fw={700}>{benefit.title}</Text>
                    <Text c="forest.8" mt={4}>{benefit.body}</Text>
                  </div>
                </div>
              );
            })}
          </SimpleGrid>
        </Container>
      </Box>

      <section className={styles.close}>
        <div className={styles.closeCopy}>
          <div className={styles.copyInner}>
            <Title order={2} className={styles.closeTitle}>
              Start with the next round
            </Title>
            <Text className={styles.lede}>Google fills your name and email. You choose the handle.</Text>
            <Group className={styles.actions} gap="sm">
              <GoogleContinue onCredential={continueWithGoogle} />
              <Button component={Link} to="/create-profile" size="lg" color="sand" c="forest.9">
                Join with email
              </Button>
            </Group>
          </div>
        </div>
        <figure className={styles.closePhoto}>
          <img src={putt} alt="A golf ball resting on the lip of the cup in warm light" loading="lazy" />
        </figure>
      </section>
    </Box>
  );
}

export default Landing;
