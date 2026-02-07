import React from 'react';
import { View, Text, StyleSheet, Alert, TouchableOpacity } from 'react-native';
import { Video, ResizeMode } from 'expo-av';
import { SafeAreaView } from 'react-native-safe-area-context';

const API_URL = 'http://192.168.1.200:3000';

export default function ResultScreen({ route, navigation }) {
    const { videoUrl } = route.params;
    const fullVideoUrl = `${API_URL}${videoUrl}`;

    return (
        <SafeAreaView style={styles.container}>
            <Text style={styles.title}>Your Vacation Story</Text>

            <View style={styles.videoCard}>
                <Video
                    style={styles.video}
                    source={{ uri: fullVideoUrl }}
                    useNativeControls
                    resizeMode={ResizeMode.CONTAIN}
                    isLooping
                />
            </View>

            <View style={styles.buttonContainer}>
                <TouchableOpacity
                    style={styles.primaryButton}
                    onPress={() => Alert.alert("Share", "Sharing functionality coming soon!")}
                    activeOpacity={0.8}
                >
                    <Text style={styles.primaryButtonText}>Share Video 📤</Text>
                </TouchableOpacity>

                <View style={{ height: 16 }} />

                <TouchableOpacity
                    style={styles.secondaryButton}
                    onPress={() => navigation.popToTop()}
                    activeOpacity={0.8}
                >
                    <Text style={styles.secondaryButtonText}>Start Over 🔄</Text>
                </TouchableOpacity>
            </View>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, padding: 24, backgroundColor: '#f5f5f5', alignItems: 'center' },
    title: {
        fontSize: 28,
        fontWeight: '800',
        marginBottom: 30,
        color: '#333',
        letterSpacing: 0.5
    },
    videoCard: {
        width: '100%',
        height: 320,
        backgroundColor: '#000',
        borderRadius: 20,
        marginBottom: 40,
        overflow: 'hidden',
        // Shadow
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.2,
        shadowRadius: 16,
        elevation: 10,
    },
    video: {
        width: '100%',
        height: '100%'
    },
    buttonContainer: { width: '100%' },
    // Custom Buttons
    primaryButton: {
        backgroundColor: '#007AFF',
        paddingVertical: 18,
        borderRadius: 30,
        alignItems: 'center',
        shadowColor: '#007AFF',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 8,
        elevation: 6,
    },
    primaryButtonText: {
        color: '#fff',
        fontSize: 18,
        fontWeight: 'bold',
        letterSpacing: 0.5
    },
    secondaryButton: {
        backgroundColor: '#E5E5EA',
        paddingVertical: 16,
        borderRadius: 30,
        alignItems: 'center',
    },
    secondaryButtonText: {
        color: '#333',
        fontSize: 17,
        fontWeight: '600'
    }
});
