import { Audio } from 'expo-av';
import * as FileSystem from 'expo-file-system';

interface RecordingSession {
  uri: string;
  duration: number;
  timestamp: string;
}

class AudioRecordingService {
  private recording: Audio.Recording | null = null;
  private sound: Audio.Sound | null = null;
  private isRecording: boolean = false;

  /**
   * Initialize audio recording permissions
   */
  async initializeAudio(): Promise<void> {
    try {
      await Audio.requestPermissionsAsync();
      await Audio.setAudioModeAsync({
        allowsRecordingIOS: true,
        interruptionModeIOS: Audio.INTERRUPTION_MODE_IOS_DO_NOT_MIX,
        playsInSilentModeIOS: true,
        interruptionModeAndroid: Audio.INTERRUPTION_MODE_ANDROID_DO_NOT_MIX,
        shouldDuckAndroid: true,
        playThroughEarpieceAndroid: false,
      });
    } catch (error) {
      console.error('Failed to initialize audio:', error);
      throw error;
    }
  }

  /**
   * Start recording audio
   */
  async startRecording(): Promise<void> {
    try {
      if (this.isRecording) {
        console.warn('Recording already in progress');
        return;
      }

      const recording = new Audio.Recording();
      await recording.prepareToRecordAsync(
        Audio.RecordingOptionsPresets.HIGH_QUALITY
      );
      await recording.startAsync();
      this.recording = recording;
      this.isRecording = true;
      console.log('Recording started');
    } catch (error) {
      console.error('Failed to start recording:', error);
      throw error;
    }
  }

  /**
   * Stop recording and save the audio file
   */
  async stopRecording(): Promise<RecordingSession | null> {
    try {
      if (!this.recording || !this.isRecording) {
        console.warn('No active recording');
        return null;
      }

      await this.recording.stopAndUnloadAsync();
      const uri = this.recording.getURI();
      const status = await this.recording.getStatusAsync();

      if (!uri) {
        throw new Error('Failed to get recording URI');
      }

      const recordingSession: RecordingSession = {
        uri,
        duration: status.durationMillis || 0,
        timestamp: new Date().toISOString(),
      };

      this.recording = null;
      this.isRecording = false;
      console.log('Recording stopped:', recordingSession);
      return recordingSession;
    } catch (error) {
      console.error('Failed to stop recording:', error);
      throw error;
    }
  }

  /**
   * Play a recorded audio file
   */
  async playRecording(uri: string): Promise<void> {
    try {
      if (this.sound) {
        await this.sound.unloadAsync();
      }

      const sound = new Audio.Sound();
      await sound.loadAsync({ uri });
      this.sound = sound;
      await this.sound.playAsync();
      console.log('Playing recording:', uri);
    } catch (error) {
      console.error('Failed to play recording:', error);
      throw error;
    }
  }

  /**
   * Stop playing audio
   */
  async stopPlayback(): Promise<void> {
    try {
      if (this.sound) {
        await this.sound.stopAsync();
        await this.sound.unloadAsync();
        this.sound = null;
        console.log('Playback stopped');
      }
    } catch (error) {
      console.error('Failed to stop playback:', error);
      throw error;
    }
  }

  /**
   * Delete a recording file
   */
  async deleteRecording(uri: string): Promise<void> {
    try {
      await FileSystem.deleteAsync(uri);
      console.log('Recording deleted:', uri);
    } catch (error) {
      console.error('Failed to delete recording:', error);
      throw error;
    }
  }

  /**
   * Get recording status
   */
  isCurrentlyRecording(): boolean {
    return this.isRecording;
  }

  /**
   * List all recordings in cache directory
   */
  async listRecordings(): Promise<string[]> {
    try {
      const cacheDir = FileSystem.cacheDirectory;
      if (!cacheDir) {
        throw new Error('Cache directory not available');
      }

      const files = await FileSystem.readDirectoryAsync(cacheDir);
      return files.filter(file => file.endsWith('.m4a') || file.endsWith('.wav'));
    } catch (error) {
      console.error('Failed to list recordings:', error);
      return [];
    }
  }

  /**
   * Cleanup resources
   */
  async cleanup(): Promise<void> {
    try {
      if (this.recording) {
        await this.recording.stopAndUnloadAsync();
      }
      if (this.sound) {
        await this.sound.unloadAsync();
      }
      this.recording = null;
      this.sound = null;
      this.isRecording = false;
      console.log('Cleanup completed');
    } catch (error) {
      console.error('Failed to cleanup:', error);
      throw error;
    }
  }
}

export default new AudioRecordingService();
