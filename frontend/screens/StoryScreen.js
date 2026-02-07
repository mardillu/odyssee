import React, { useState } from 'react';
import { View, Text, TextInput, Button, ScrollView, StyleSheet, ActivityIndicator, Alert, Image, TouchableOpacity } from 'react-native';
import axios from 'axios';
import { SafeAreaView } from 'react-native-safe-area-context';

const API_URL = 'http://192.168.1.200:3000/api';

export default function StoryScreen({ route, navigation }) {
    // data contains { descriptions: [], story: { story: "...", segments: [] } }
    const { data: initialData, images } = route.params;

    const [storyText, setStoryText] = useState(initialData.story.story);
    // Initialize descriptions state with whatever backend sent (handles both old/new structure if compatible)
    // New backend sends description, location, city, timeOfDay, mood, activity in the item
    const [descriptions, setDescriptions] = useState(initialData.descriptions.map(d => ({
        ...d,
        location: d.location || '',
        city: d.city || '',
        timeOfDay: d.timeOfDay || '',
        mood: d.mood || ''
    })));

    const [loading, setLoading] = useState(false);
    const [status, setStatus] = useState('');

    const handleUpdateDescription = (index, field, value) => {
        const updated = [...descriptions];
        updated[index] = { ...updated[index], [field]: value };
        setDescriptions(updated);
    };

    const handleRegenerateStory = async () => {
        setLoading(true);
        setStatus('Regenerating Story...');
        try {
            const res = await axios.post(`${API_URL}/regenerate`, {
                descriptions: descriptions
            });
            setStoryText(res.data.story.story);
            Alert.alert("Success", "Story regenerated based on your updates!");
        } catch (error) {
            console.error(error);
            Alert.alert("Error", "Failed to regenerate story.");
        } finally {
            setLoading(false);
        }
    };

    const handleCreateVideo = async () => {
        setLoading(true);
        setStatus('Generating Voiceover...');

        try {
            // 1. Generate Audio (TTS)
            const ttsRes = await axios.post(`${API_URL}/tts`, {
                text: storyText
            });

            const { audioPath } = ttsRes.data;

            // 2. Generate Video
            setStatus('Stitching Video...');
            // Need absolute or relative paths that backend understands
            // images from 'upload' are like { path: '/uploads/file.jpg', filename: '...' }
            // Backend expects array of paths relative to root or absolute.
            // Let's pass what we got from upload response: paths like '/uploads/xxx.jpg'
            // We need to strip leading slash if backend expects 'uploads/...' or handle it there.
            // Backend videoRoutes maps them to absolute.

            const imagePaths = images.map(img => img.path.startsWith('/') ? img.path.substring(1) : img.path);

            const videoRes = await axios.post(`${API_URL}/video`, {
                imagePaths: imagePaths,
                audioPath: audioPath // Backend returns full path for internal use
            }, {
                timeout: 300000 // 5 minutes timeout
            });

            setLoading(false);
            navigation.navigate('Result', { videoUrl: videoRes.data.videoUrl });

        } catch (error) {
            console.error(error);
            setLoading(false);
            Alert.alert("Error", "Failed to create video.");
        }
    };

    return (
        <SafeAreaView style={styles.container}>
            <ScrollView>
                <Text style={styles.header}>Review Your Story</Text>

                <Text style={styles.label}>Full Story (Editable):</Text>
                <TextInput
                    style={styles.storyInput}
                    multiline
                    value={storyText}
                    onChangeText={setStoryText}
                />

                <Text style={styles.subHeader}>Image Details (for Regeneration):</Text>
                {descriptions.map((item, index) => {
                    // Construct Image URI
                    // images[index].path usually looks like 'uploads/filename.jpg' or '/uploads/...'
                    // We need 'http://server:3000/uploads/...'
                    // API_URL is .../api, so we strip /api
                    const fileUri = images[index]?.path
                        ? `${API_URL.replace('/api', '')}/${images[index].path.replace('uploads/', 'uploads/').replace(/^\//, '')}`
                        : null;

                    return (
                        <View key={index} style={styles.imageCard}>
                            <View style={styles.cardContent}>
                                {/* Left Side: Thumbnail */}
                                {fileUri && (
                                    <Image
                                        source={{ uri: fileUri }}
                                        style={styles.thumbnail}
                                    />
                                )}

                                {/* Right Side: Vertical Inputs */}
                                <View style={styles.inputsContainer}>
                                    <View style={styles.inputGroup}>
                                        <Text style={styles.fieldLabel}>Location:</Text>
                                        <TextInput
                                            style={styles.input}
                                            value={item.location}
                                            placeholder="Location"
                                            onChangeText={(text) => handleUpdateDescription(index, 'location', text)}
                                        />
                                    </View>

                                    <View style={styles.inputGroup}>
                                        <Text style={styles.fieldLabel}>City:</Text>
                                        <TextInput
                                            style={styles.input}
                                            value={item.city}
                                            placeholder="City"
                                            onChangeText={(text) => handleUpdateDescription(index, 'city', text)}
                                        />
                                    </View>

                                    <View style={styles.inputGroup}>
                                        <Text style={styles.fieldLabel}>Time:</Text>
                                        <TextInput
                                            style={styles.input}
                                            value={item.timeOfDay}
                                            placeholder="Time"
                                            onChangeText={(text) => handleUpdateDescription(index, 'timeOfDay', text)}
                                        />
                                    </View>

                                    <View style={styles.inputGroup}>
                                        <Text style={styles.fieldLabel}>Mood:</Text>
                                        <TextInput
                                            style={styles.input}
                                            value={item.mood}
                                            placeholder="Mood"
                                            onChangeText={(text) => handleUpdateDescription(index, 'mood', text)}
                                        />
                                    </View>
                                </View>
                            </View>

                            {/* Optional: Keep raw description below or accessible if needed 
                            <Text style={styles.readOnlyText}>{item.description}</Text>
                            */}
                        </View>
                    );
                })}

                <TouchableOpacity
                    style={styles.secondaryButton}
                    onPress={handleRegenerateStory}
                    activeOpacity={0.8}
                >
                    <Text style={styles.secondaryButtonText}>✨ Regenerate Story</Text>
                </TouchableOpacity>

                <View style={{ height: 30 }} />

                {loading ? (
                    <View style={styles.loadingContainer}>
                        <ActivityIndicator size="large" color="#007AFF" />
                        <Text style={{ marginTop: 10, color: '#666', fontSize: 16 }}>{status}</Text>
                    </View>
                ) : (
                    <TouchableOpacity
                        style={styles.primaryButton}
                        onPress={handleCreateVideo}
                        activeOpacity={0.8}
                    >
                        <Text style={styles.primaryButtonText}>🎬 Create Video</Text>
                    </TouchableOpacity>
                )}
                <View style={{ height: 50 }} />
            </ScrollView>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, padding: 20, backgroundColor: '#f5f5f5' }, // Softer background
    header: { fontSize: 28, fontWeight: '800', marginBottom: 20, color: '#333', letterSpacing: 0.5 },
    subHeader: { fontSize: 20, fontWeight: '700', marginTop: 24, marginBottom: 16, color: '#444' },
    label: { fontSize: 14, fontWeight: '600', marginBottom: 8, color: '#666', textTransform: 'uppercase', letterSpacing: 1 },

    storyInput: {
        height: 160,
        backgroundColor: '#fff',
        borderRadius: 16,
        padding: 16,
        fontSize: 16,
        lineHeight: 24,
        color: '#333',
        textAlignVertical: 'top',
        // Shadow
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 8,
        elevation: 2,
    },

    imageCard: {
        marginBottom: 20,
        padding: 12,
        backgroundColor: '#fff',
        borderRadius: 20,
        // Shadow
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.08,
        shadowRadius: 12,
        elevation: 4,
    },
    cardContent: {
        flexDirection: 'row',
    },
    thumbnail: {
        width: 100,
        height: 140,
        borderRadius: 12,
        marginRight: 16,
        backgroundColor: '#eee',
        resizeMode: 'cover'
    },
    inputsContainer: {
        flex: 1,
        justifyContent: 'space-between',
        paddingVertical: 2
    },
    inputGroup: {
        marginBottom: 8,
        flexDirection: 'row',
        alignItems: 'center'
    },
    fieldLabel: {
        fontSize: 11,
        fontWeight: '700',
        color: '#888',
        width: 50,
        marginRight: 8,
        textTransform: 'uppercase'
    },
    input: {
        flex: 1,
        backgroundColor: '#f9f9f9',
        borderRadius: 8,
        paddingHorizontal: 10,
        paddingVertical: 6,
        fontSize: 14,
        color: '#333',
        height: 36,
        borderWidth: 1,
        borderColor: 'transparent' // Cleaner look, rely on background
    },

    // Custom Buttons
    primaryButton: {
        backgroundColor: '#007AFF',
        paddingVertical: 16,
        borderRadius: 30, // Pill shape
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
        fontWeight: '600',
        letterSpacing: 0.5
    },
    secondaryButton: {
        backgroundColor: '#FF9500', // Orange
        paddingVertical: 14,
        borderRadius: 30,
        alignItems: 'center',
        // Shadow
        shadowColor: '#FF9500',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 8,
        elevation: 6,
    },
    secondaryButtonText: {
        color: '#fff',
        fontSize: 16,
        fontWeight: '600'
    },
    loadingContainer: { marginTop: 30, alignItems: 'center' }
});
