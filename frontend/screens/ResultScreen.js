import React from 'react';
import { View, Text, Button, StyleSheet, Alert } from 'react-native';
import { Video, ResizeMode } from 'expo-av';
import { SafeAreaView } from 'react-native-safe-area-context';

const API_URL = 'http://172.31.124.53:3000';

export default function ResultScreen({ route, navigation }) {
    const { videoUrl } = route.params;
    // videoUrl is like '/uploads/video.mp4'
    const fullVideoUrl = `${API_URL}${videoUrl}`;

    return (
        <SafeAreaView style={styles.container}>
            <Text style={styles.title}>Your Vacation Story</Text>

            <Video
                style={styles.video}
                source={{ uri: fullVideoUrl }}
                useNativeControls
                resizeMode={ResizeMode.CONTAIN}
                isLooping
            />

            <View style={styles.buttonContainer}>
                <Button title="Share Video" onPress={() => Alert.alert("Share", "Sharing functionality coming soon!")} />
                <View style={{ height: 10 }} />
                <Button title="Start Over" onPress={() => navigation.popToTop()} />
            </View>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, padding: 20, backgroundColor: '#fff', alignItems: 'center' },
    title: { fontSize: 24, fontWeight: 'bold', marginBottom: 20 },
    video: { width: '100%', height: 300, marginBottom: 20, backgroundColor: 'black' },
    buttonContainer: { width: '100%' }
});
