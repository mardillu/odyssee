import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createStackNavigator } from '@react-navigation/stack';
import UploadScreen from './screens/UploadScreen';
import StoryScreen from './screens/StoryScreen';
import ResultScreen from './screens/ResultScreen';

const Stack = createStackNavigator();

export default function App() {
  return (
    <NavigationContainer>
      <Stack.Navigator initialRouteName="Upload">
        <Stack.Screen name="Upload" component={UploadScreen} options={{ headerShown: false }} />
        <Stack.Screen name="Story" component={StoryScreen} options={{ title: 'Edit Story' }} />
        <Stack.Screen name="Result" component={ResultScreen} options={{ title: 'Final Video' }} />
      </Stack.Navigator>
    </NavigationContainer>
  );
}
