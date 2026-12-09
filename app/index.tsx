import { Redirect } from 'expo-router';
import React from 'react';
import { useAuth } from '../src/context/AuthContext';

export default function IndexRoute() {
  const { user, isLoading } = useAuth();
  if (isLoading) {
    return null;
  }
  return <Redirect href={user ? '/(tabs)/lost' : '/login'} />;
}
