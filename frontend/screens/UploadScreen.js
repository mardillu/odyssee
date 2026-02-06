import React, { useState } from 'react';
import { View, Text, Button, Image, FlatList, StyleSheet, ActivityIndicator, TouchableOpacity, Alert } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import axios from 'axios';
import { SafeAreaView } from 'react-native-safe-area-context';

// API URL - Change this to your computer's IP if testing on physical device
const API_URL = 'http://172.31.124.53:3000/api';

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
            />

            {loading ? (
                <View style={styles.loadingContainer}>
                    <ActivityIndicator size="large" color="#0000ff" />
                    <Text>{status}</Text>
                </View>
            ) : (
                <View style={styles.buttonContainer}>
                    <Button title="Pick Images" onPress={pickImages} />
                    <View style={{ height: 10 }} />
                    <Button title="Analyze & Create Story" onPress={handleNext} disabled={images.length === 0} />
                </View>
            )}
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, padding: 20, backgroundColor: '#fff' },
    title: { fontSize: 24, fontWeight: 'bold', marginBottom: 20, textAlign: 'center' },
    thumbnail: { width: 100, height: 100, margin: 5, borderRadius: 5 },
    loadingContainer: { marginTop: 20, alignItems: 'center' },
    buttonContainer: { marginTop: 20 }
});
