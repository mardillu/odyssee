import React, { useState } from 'react';
import { View, Text, StyleSheet, Alert, TouchableOpacity, ActivityIndicator } from 'react-native';
import { Video, ResizeMode } from 'expo-av';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import * as MediaLibrary from 'expo-media-library';

const API_URL = 'http://10.187.204.53:3000'; // Note: ResultScreen constructs url differently?

export default function ResultScreen({ route, navigation }) {
    const { videoUrl } = route.params;
    const fullVideoUrl = `${API_URL}${videoUrl}`;

    const [sharing, setSharing] = useState(false);
    const [saving, setSaving] = useState(false);
    const [isBuffering, setIsBuffering] = useState(true); // Start as buffering

    const downloadVideo = async () => {
        try {
            const filename = videoUrl.split('/').pop();
            const fileUri = FileSystem.cacheDirectory + filename;

            // Check if file already exists? Or just overwrite. Overwrite is safer for updates.
            const { uri } = await FileSystem.downloadAsync(fullVideoUrl, fileUri);
            return uri;
        } catch (e) {
            console.error("Download error:", e);
            throw new Error("Failed to download video.");
        }
    };

    const handleShare = async () => {
        if (!(await Sharing.isAvailableAsync())) {
            Alert.alert("Error", "Sharing is not available on this device");
            return;
        }

        setSharing(true);
        try {
            const localUri = await downloadVideo();
            await Sharing.shareAsync(localUri);
        } catch (e) {
            Alert.alert("Error", "Failed to share video: " + e.message);
        } finally {
            setSharing(false);
        }
    };

    const handleSave = async () => {
        setSaving(true);
        try {
            const { status } = await MediaLibrary.requestPermissionsAsync(true);
            if (status !== 'granted') {
                Alert.alert("Permission needed", "We need permission to save to your gallery");
                return;
            }

            const localUri = await downloadVideo();
            await MediaLibrary.saveToLibraryAsync(localUri);

            Alert.alert(
                "Saved! 📸",
                "Video saved to gallery. Would you like to share or open it?",
                [
                    { text: "Done", style: "cancel" },
                    {
                        text: "Open / Share",
                        onPress: async () => {
                            if (await Sharing.isAvailableAsync()) {
                                await Sharing.shareAsync(localUri);
                            } else {
                                Alert.alert("Error", "Sharing not available");
                            }
                        }
                    }
                ]
            );
        } catch (e) {
            console.error(e);
            Alert.alert("Error", "Failed to save video: " + e.message);
        } finally {
            setSaving(false);
        }
    };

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
                    shouldPlay={false}
                    onLoadStart={() => setIsBuffering(true)}
                    onLoad={() => setIsBuffering(false)}
                    onPlaybackStatusUpdate={(status) => {
                        // Show loader if buffering or if we are supposed to play but haven't started yet (position 0)
                        if (status.isBuffering) {
                            setIsBuffering(true);
                        } else if (status.isPlaying) {
                            setIsBuffering(false);
                        }
                    }}
                />

                {isBuffering && (
                    <View style={styles.bufferingOverlay} pointerEvents="none">
                        <ActivityIndicator size="large" color="#fff" />
                        <Text style={styles.bufferingText}>Loading story...</Text>
                    </View>
                )}
            </View>

            <View style={styles.buttonContainer}>
                <TouchableOpacity
                    style={styles.primaryButton}
                    onPress={handleShare}
                    disabled={sharing || saving}
                    activeOpacity={0.8}
                >
                    {sharing ? (
                        <ActivityIndicator color="#fff" />
                    ) : (
                        <Text style={styles.primaryButtonText}>Share Video</Text>
                    )}
                </TouchableOpacity>

                <View style={{ height: 16 }} />

                <TouchableOpacity
                    style={[styles.primaryButton, { backgroundColor: '#34C759' }]} // Green for save
                    onPress={handleSave}
                    disabled={sharing || saving}
                    activeOpacity={0.8}
                >
                    {saving ? (
                        <ActivityIndicator color="#fff" />
                    ) : (
                        <Text style={styles.primaryButtonText}>Save to Gallery</Text>
                    )}
                </TouchableOpacity>

                <View style={{ height: 16 }} />

                <TouchableOpacity
                    style={styles.secondaryButton}
                    onPress={() => navigation.popToTop()}
                    disabled={sharing || saving}
                    activeOpacity={0.8}
                >
                    <Text style={styles.secondaryButtonText}>Start Over</Text>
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
    bufferingOverlay: {
        ...StyleSheet.absoluteFillObject,
        backgroundColor: 'rgba(0,0,0,0.5)',
        justifyContent: 'center',
        alignItems: 'center',
        zIndex: 10
    },
    bufferingText: {
        color: '#fff',
        marginTop: 10,
        fontWeight: '600'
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
