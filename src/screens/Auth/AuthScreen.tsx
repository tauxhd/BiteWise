import React, { useState } from 'react';
import LoginScreen from './LoginScreen';
import SignupScreen from './SignupScreen';
import OnboardingScreen from './OnboardingScreen';

interface Props {
  onSuccess: () => void;
}

type Screen = 'login' | 'signup' | 'onboarding';

export default function AuthScreen({ onSuccess }: Props) {
  const [screen, setScreen] = useState<Screen>('login');

  if (screen === 'onboarding') {
    return <OnboardingScreen onComplete={onSuccess} />;
  }

  if (screen === 'signup') {
    return (
      <SignupScreen
        onSwitch={() => setScreen('login')}
        onSuccess={() => setScreen('onboarding')}
      />
    );
  }

  return (
    <LoginScreen
      onSwitch={() => setScreen('signup')}
      onSuccess={onSuccess}
    />
  );
}
