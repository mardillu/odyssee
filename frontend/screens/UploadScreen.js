import React, { useState } from 'react';
import { View, Text, Button, Image, FlatList, StyleSheet, ActivityIndicator, TouchableOpacity, Alert } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import axios from 'axios';
import { SafeAreaView } from 'react-native-safe-area-context';

// API URL - Production (Cloud Run)
const API_URL = 'https://odyssea-backend-357881092183.us-central1.run.app/api';
// API URL - Local Testing
// const API_URL = 'http://192.168.1.199:3000/api';

export default function UploadScreen({ navigation }) {
    const [images, setImages] = useState([]);
    const [loading, setLoading] = useState(false);
    const [status, setStatus] = useState('');

    const pickImages = async () => {
        let result = await ImagePicker.launchImageLibraryAsync({
            mediaTypes: ImagePicker.MediaTypeOptions.Images,
            allowsMultipleSelection: true,
            quality: 1,
        });

        if (!result.canceled) {
            setImages([...images, ...result.assets]);
        }
    };

    const handleNext = async () => {
        if (images.length === 0) {
            Alert.alert("Please select at least one image");
            return;
        }

        setLoading(true);
        setStatus('Uploading images...');

        try {
            // 1. Upload Images
            const formData = new FormData();
            images.forEach((img, index) => {
                const uriParts = img.uri.split('.');
                const fileType = uriParts[uriParts.length - 1];

                formData.append('photos', {
                    uri: img.uri,
                    name: `photo_${index}.${fileType}`,
                    type: `image/${fileType}`,
                });
            });

            const uploadRes = await axios.post(`${API_URL}/upload`, formData, {
                headers: { 'Content-Type': 'multipart/form-data' },
            });

            console.log("DEBUG: Upload Response Status:", uploadRes.status);
            console.log("DEBUG: Upload Response Data:", JSON.stringify(uploadRes.data, null, 2));

            const uploadedFiles = uploadRes.data.files; // Array of { path: '/uploads/...' }

            // 2. Analyze Images
            setStatus('Analyzing images with Gemini...');
            // Normalize paths to be relative (remove leading /) if needed, usually backend handles it
            const filePaths = uploadedFiles.map(f => f.filename ? `uploads/${f.filename}` : f.path);

            const analyzeRes = await axios.post(`${API_URL}/analyze`, {
                filePaths: filePaths
            });

            setLoading(false);
            navigation.navigate('Story', {
                data: analyzeRes.data,
                images: uploadedFiles
            });

        } catch (error) {
            console.error(error);
            setLoading(false);
            Alert.alert("Error", JSON.stringify(error, null, 2) || "Failed to analyze images.");
        }
    };

    return (
        <SafeAreaView style={styles.container}>
            <Text style={styles.title}>Create Your Story</Text>

            <FlatList
                data={images}
                keyExtractor={(item, index) => index.toString()}
                numColumns={3}
                renderItem={({ item }) => (
                    <Image source={{ uri: item.uri }} style={styles.thumbnail} />
                )}
                contentContainerStyle={styles.listContent}
            />

            {loading ? (
                <View style={styles.loadingContainer}>
                    <ActivityIndicator size="large" color="#007AFF" />
                    <Text style={styles.loadingText}>{status}</Text>
                </View>
            ) : (
                <View style={styles.buttonContainer}>
                    <TouchableOpacity
                        style={styles.secondaryButton}
                        onPress={pickImages}
                        activeOpacity={0.8}
                    >
                        <Text style={styles.secondaryButtonText}>Pick Images</Text>
                    </TouchableOpacity>

                    <View style={{ height: 16 }} />

                    <TouchableOpacity
                        style={[styles.primaryButton, images.length === 0 && styles.disabledButton]}
                        onPress={handleNext}
                        disabled={images.length === 0}
                        activeOpacity={0.8}
                    >
                        <Text style={styles.primaryButtonText}>Analyze & Create Story</Text>
                    </TouchableOpacity>
                </View>
            )}

            <Text style={styles.disclaimerText}>
                Photos are processed temporarily for this session and are not permanently stored.
            </Text>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, padding: 24, backgroundColor: '#f5f5f5' },
    title: {
        fontSize: 32,
        fontWeight: '800',
        marginBottom: 30,
        textAlign: 'center',
        color: '#333',
        letterSpacing: 0.5
    },
    listContent: {
        alignItems: 'center',
        paddingBottom: 20
    },
    thumbnail: {
        width: 100,
        height: 100,
        margin: 6,
        borderRadius: 16, // More rounded
        backgroundColor: '#ddd'
    },
    loadingContainer: {
        marginTop: 40,
        alignItems: 'center'
    },
    loadingText: {
        marginTop: 12,
        fontSize: 16,
        color: '#666',
        fontWeight: '500'
    },
    buttonContainer: {
        marginTop: 20,
        marginBottom: 20
    },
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
    disabledButton: {
        backgroundColor: '#A0C8FF',
        shadowOpacity: 0
    },
    secondaryButton: {
        backgroundColor: '#E5E5EA',
        paddingVertical: 16,
        borderRadius: 30,
        alignItems: 'center',
    },
    secondaryButtonText: {
        color: '#007AFF',
        fontSize: 17,
        fontWeight: '600'
    },
    disclaimerText: {
        marginTop: 20,
        textAlign: 'center',
        color: '#999',
        fontSize: 12,
        fontStyle: 'italic'
    }
});
