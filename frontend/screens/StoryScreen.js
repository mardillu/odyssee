import React, { useState } from 'react';
import { View, Text, TextInput, Button, ScrollView, StyleSheet, ActivityIndicator, Alert, Image } from 'react-native';
import axios from 'axios';
import { SafeAreaView } from 'react-native-safe-area-context';

const API_URL = 'http://172.31.124.53:3000/api';

export default function StoryScreen({ route, navigation }) {
    // data contains { descriptions: [], story: { story: "...", segments: [] } }
    const { data, images } = route.params;

    const [storyText, setStoryText] = useState(data.story.story);
    const [loading, setLoading] = useState(false);
    const [status, setStatus] = useState('');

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

                <Text style={styles.subHeader}>Analysis Details:</Text>
                {data.descriptions.map((item, index) => (
                    <View key={index} style={styles.imageCard}>
                        {/* Display image thumbnail if possible - we need full URL */}
                        {/* Assuming we can construct url from backend */}
                        <Text style={styles.imageLabel}>Image {index + 1}: {item.description}</Text>
                    </View>
                ))}

                {loading ? (
                    <View style={styles.loadingContainer}>
                        <ActivityIndicator size="large" color="#0000ff" />
                        <Text>{status}</Text>
                    </View>
                ) : (
                    <Button title="Create Video" onPress={handleCreateVideo} />
                )}
            </ScrollView>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, padding: 16, backgroundColor: '#fff' },
    header: { fontSize: 22, fontWeight: 'bold', marginBottom: 10 },
    subHeader: { fontSize: 18, fontWeight: 'bold', marginTop: 20, marginBottom: 10 },
    label: { fontSize: 16, marginBottom: 5 },
    storyInput: {
        height: 150,
        borderColor: '#ccc',
        borderWidth: 1,
        padding: 10,
        borderRadius: 5,
        textAlignVertical: 'top'
    },
    imageCard: {
        marginBottom: 10,
        padding: 10,
        backgroundColor: '#f9f9f9',
        borderRadius: 5
    },
    imageLabel: { fontStyle: 'italic', fontSize: 12 },
    loadingContainer: { marginTop: 20, alignItems: 'center' }
});
