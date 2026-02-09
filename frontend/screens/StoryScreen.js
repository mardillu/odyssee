import React, { useState, useCallback, memo } from 'react';
import { View, Text, TextInput, ScrollView, StyleSheet, ActivityIndicator, Alert, Image, TouchableOpacity, FlatList, KeyboardAvoidingView, Platform } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import axios from 'axios';
import { SafeAreaView } from 'react-native-safe-area-context';

const API_URL = 'https://odyssea-backend-357881092183.us-central1.run.app/api';

// Memoized Card Component to prevent unnecessary re-renders
const ImageCard = memo(({ item, index, onUpdate, apiBaseUrl }) => {
    // Construct Image URI Helper
    const fileUri = item?.path
        ? `${apiBaseUrl}/${item.path.replace('uploads/', 'uploads/').replace(/^\//, '')}`
        : null;

    return (
        <View style={styles.imageCard}>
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
                    <InputGroup label="Location" value={item.location} field="location" index={index} onUpdate={onUpdate} />
                    <InputGroup label="City" value={item.city} field="city" index={index} onUpdate={onUpdate} />
                    <InputGroup label="Time" value={item.timeOfDay} field="timeOfDay" index={index} onUpdate={onUpdate} />
                    <InputGroup label="Mood" value={item.mood} field="mood" index={index} onUpdate={onUpdate} />
                </View>
            </View>
        </View>
    );
});

// Helper for Inputs to keep code clean
const InputGroup = ({ label, value, field, index, onUpdate }) => (
    <View style={styles.inputGroup}>
        <Text style={styles.fieldLabel}>{label}:</Text>
        <TextInput
            style={styles.input}
            value={value}
            placeholder={label}
            onChangeText={(text) => onUpdate(index, field, text)}
        />
    </View>
);

export default function StoryScreen({ route, navigation }) {
    // data contains { descriptions: [], story: { story: "...", segments: [] } }
    const { data: initialData, images } = route.params;

    const [storyText, setStoryText] = useState(initialData.story.story);
    const [descriptions, setDescriptions] = useState(initialData.descriptions.map((d, index) => ({
        ...d,
        path: images[index]?.path, // Ensure we carry over the file path!
        location: d.location || '',
        city: d.city || '',
        timeOfDay: d.timeOfDay || '',
        mood: d.mood || ''
    })));

    const [loading, setLoading] = useState(false);
    const [status, setStatus] = useState('');
    const [selectedVoice, setSelectedVoice] = useState('Aoede'); // Default Female

    const handleUpdateDescription = useCallback((index, field, value) => {
        setDescriptions(prev => {
            const updated = [...prev];
            // Only update if value actually changed to avoid churn (though React state setter handles this mostly)
            if (updated[index][field] === value) return prev;
            updated[index] = { ...updated[index], [field]: value };
            return updated;
        });
    }, []);

    const handleRegenerateStory = async () => {
        setLoading(true);
        setStatus('Regenerating Story...');
        try {
            const res = await axios.post(`${API_URL}/analyze/regenerate`, {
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
                text: storyText,
                voice: selectedVoice
            });

            const { audioPath } = ttsRes.data;

            // 2. Generate Video
            setStatus('Stitching Video...');

            const imagePaths = images.map(img => img.path.startsWith('/') ? img.path.substring(1) : img.path);

            const videoRes = await axios.post(`${API_URL}/video`, {
                imagePaths: imagePaths,
                audioPath: audioPath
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

    const showInfo = () => {
        Alert.alert(
            "How this works",
            "Gemini analyzes the visual features of your photos (like location, mood, and time) to craft a unique story. \n\nYou can edit the text if it's not quite right!",
            [{ text: "Got it" }]
        );
    };

    const renderHeader = () => (
        <View style={{ marginHorizontal: 8 }}>
            <View style={styles.headerRow}>
                <Text style={styles.header}>Review Your Story</Text>
                <TouchableOpacity onPress={showInfo} style={styles.infoButton}>
                    <Ionicons name="information-circle-outline" size={24} color="#007AFF" />
                </TouchableOpacity>
            </View>

            <View style={styles.voiceContainer}>
                <Text style={styles.voiceLabel}>Narrator Voice:</Text>
                <View style={styles.voiceOptions}>
                    <TouchableOpacity
                        style={[styles.voiceOption, selectedVoice === 'Aoede' && styles.voiceOptionSelected]}
                        onPress={() => setSelectedVoice('Aoede')}
                    >
                        <Text style={[styles.voiceText, selectedVoice === 'Aoede' && styles.voiceTextSelected]}>👩 Female</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                        style={[styles.voiceOption, selectedVoice === 'Fenrir' && styles.voiceOptionSelected]}
                        onPress={() => setSelectedVoice('Fenrir')}
                    >
                        <Text style={[styles.voiceText, selectedVoice === 'Fenrir' && styles.voiceTextSelected]}>👨 Male</Text>
                    </TouchableOpacity>
                </View>
            </View>

            <Text style={styles.label}>Full Story (Editable):</Text>
            <TextInput
                style={styles.storyInput}
                multiline
                value={storyText}
                onChangeText={setStoryText}
                scrollEnabled={true}
                nestedScrollEnabled={true}
            />
            <Text style={styles.aiDisclaimer}>
                AI can make mistakes. Please review your story.
            </Text>

            <Text style={styles.subHeader}>Picture Details:</Text>
        </View>
    );

    const renderFooter = () => (
        <View style={{ paddingBottom: 20, marginHorizontal: 8 }}>
            <TouchableOpacity
                style={styles.secondaryButton}
                onPress={handleRegenerateStory}
                activeOpacity={0.8}
            >
                <Text style={styles.secondaryButtonText}>Regenerate Story</Text>
            </TouchableOpacity>

            <View style={{ height: 16 }} />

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
                    <Text style={styles.primaryButtonText}>Create Video</Text>
                </TouchableOpacity>
            )}
        </View>
    );

    return (
        <SafeAreaView style={styles.container}>
            <KeyboardAvoidingView
                behavior={Platform.OS === "ios" ? "padding" : "height"}
                style={{ flex: 1 }}
                keyboardVerticalOffset={10}
            >
                <FlatList
                    data={descriptions}
                    keyExtractor={(item, index) => index.toString()}
                    renderItem={({ item, index }) => (
                        <ImageCard
                            item={item}
                            index={index}
                            onUpdate={handleUpdateDescription}
                            apiBaseUrl={API_URL.replace('/api', '')}
                        />
                    )}
                    ListHeaderComponent={renderHeader}
                    ListFooterComponent={renderFooter}
                    keyboardShouldPersistTaps="handled"
                    removeClippedSubviews={true} // Optimization
                    initialNumToRender={5}
                />
            </KeyboardAvoidingView>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, marginHorizontal: 8, backgroundColor: '#f5f5f5' },
    headerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20, marginTop: 10 },
    header: { fontSize: 28, fontWeight: '800', color: '#333', letterSpacing: 0.5 },
    infoButton: { padding: 8 },
    aiDisclaimer: { fontSize: 12, color: '#888', fontStyle: 'italic', marginTop: 8, textAlign: 'right' },
    subHeader: { fontSize: 20, fontWeight: '700', marginTop: 24, marginBottom: 16, color: '#444' },
    label: { fontSize: 14, fontWeight: '600', marginBottom: 8, color: '#666', textTransform: 'uppercase', letterSpacing: 1 },

    voiceContainer: { flexDirection: 'row', alignItems: 'center', marginBottom: 20, backgroundColor: '#fff', padding: 12, borderRadius: 16 },
    voiceLabel: { fontSize: 16, fontWeight: '600', marginRight: 12, color: '#333' },
    voiceOptions: { flexDirection: 'row', gap: 10 },
    voiceOption: { paddingVertical: 8, paddingHorizontal: 16, borderRadius: 20, backgroundColor: '#f0f0f0', borderWidth: 1, borderColor: 'transparent' },
    voiceOptionSelected: { backgroundColor: '#E3F2FD', borderColor: '#007AFF' },
    voiceText: { fontSize: 14, color: '#666' },
    voiceTextSelected: { color: '#007AFF', fontWeight: 'bold' },

    storyInput: {
        height: 150, // Dynamic height better?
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
        marginHorizontal: 8,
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
        flexDirection: 'column',
        alignItems: 'flex-start'
    },
    fieldLabel: {
        fontSize: 11,
        fontWeight: '700',
        color: '#888',
        width: 100,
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
        width: '100%',
        borderWidth: 1,
        borderColor: 'transparent'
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
