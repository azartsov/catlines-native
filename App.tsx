import { useEffect, useState } from "react";

import AsyncStorage from "@react-native-async-storage/async-storage";
import { setAudioModeAsync, useAudioPlayer } from "expo-audio";
import { BackHandler } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { FALL_DROP_AUDIO, HEAVY_FALL_DROP_AUDIO, INTRO_LOOP_AUDIO, MATCH_CLEAR_AUDIO } from "./src/assets/audio";
import { HelpOverlay } from "./src/components/HelpOverlay";
import { GAME_SAVE_KEY, hasContinueableSave } from "./src/game/save";
import { CatLinesGameScreen } from "./src/screens/CatLinesGameScreen";
import { GameSplashScreen } from "./src/screens/GameSplashScreen";

export default function App() {
  const [started, setStarted] = useState(false);
  const [audioReady, setAudioReady] = useState(false);
  const [audioMuted, setAudioMuted] = useState(false);
  const [splashHelpVisible, setSplashHelpVisible] = useState(false);
  const [hasSavedProgress, setHasSavedProgress] = useState(false);
  const introPlayer = useAudioPlayer(INTRO_LOOP_AUDIO, { keepAudioSessionActive: true });
  const clearPlayer = useAudioPlayer(MATCH_CLEAR_AUDIO, { keepAudioSessionActive: true });
  const fallPlayer = useAudioPlayer(FALL_DROP_AUDIO, { keepAudioSessionActive: true });
  const heavyFallPlayer = useAudioPlayer(HEAVY_FALL_DROP_AUDIO, { keepAudioSessionActive: true });

  useEffect(() => {
    async function loadAudio() {
      try {
        await setAudioModeAsync({
          playsInSilentMode: true,
          shouldPlayInBackground: false,
          interruptionMode: "mixWithOthers",
          shouldRouteThroughEarpiece: false,
        });
      } catch (error) {
        console.warn("Audio mode init failed", error);
      }
      setAudioReady(true);
    }

    void loadAudio();
  }, []);

  useEffect(() => {
    introPlayer.loop = true;
    introPlayer.volume = audioMuted ? 0 : 0.58;
    clearPlayer.volume = audioMuted ? 0 : 0.74;
    fallPlayer.volume = audioMuted ? 0 : 0.62;
    heavyFallPlayer.volume = audioMuted ? 0 : 0.82;
  }, [audioMuted, clearPlayer, fallPlayer, heavyFallPlayer, introPlayer]);

  useEffect(() => {
    if (!audioReady || started) {
      return;
    }

    introPlayer.play();
  }, [audioReady, started, introPlayer]);

  useEffect(() => {
    if (started) {
      return;
    }

    let active = true;

    async function refreshSavedProgress() {
      try {
        const raw = await AsyncStorage.getItem(GAME_SAVE_KEY);
        const parsed = raw ? (JSON.parse(raw) as unknown) : null;

        if (active) {
          setHasSavedProgress(hasContinueableSave(parsed));
        }
      } catch {
        if (active) {
          setHasSavedProgress(false);
        }
      }
    }

    void refreshSavedProgress();

    return () => {
      active = false;
    };
  }, [started]);

  async function handleStart() {
    setStarted(true);
    introPlayer.pause();
  }

  async function handleExitGame() {
    try {
      await introPlayer.seekTo(0);
    } catch {
      // Ignore seek races when returning to the splash.
    }

    setSplashHelpVisible(false);
    setHasSavedProgress(true);
    setStarted(false);
  }

  async function playMatchSound() {
    if (!audioReady || audioMuted) {
      return;
    }

    try {
      await clearPlayer.seekTo(0);
    } catch {
      // Ignore seek races and fall through to playback.
    }

    clearPlayer.play();
  }

  async function playFallSound() {
    if (!audioReady || audioMuted) {
      return;
    }

    try {
      await fallPlayer.seekTo(0);
    } catch {
      // Ignore seek races and fall through to playback.
    }

    fallPlayer.play();
  }

  async function playHeavyFallSound() {
    if (!audioReady || audioMuted) {
      return;
    }

    try {
      await heavyFallPlayer.seekTo(0);
    } catch {
      // Ignore seek races and fall through to playback.
    }

    heavyFallPlayer.play();
  }

  if (!started) {
    return (
      <SafeAreaProvider>
        <GameSplashScreen
          onStart={() => void handleStart()}
          audioMuted={audioMuted}
          onToggleAudio={() => setAudioMuted((current) => !current)}
          onOpenHelp={() => setSplashHelpVisible(true)}
          onExit={() => BackHandler.exitApp()}
          hasSavedProgress={hasSavedProgress}
        />
        <HelpOverlay visible={splashHelpVisible} onClose={() => setSplashHelpVisible(false)} />
      </SafeAreaProvider>
    );
  }

  return (
    <SafeAreaProvider>
      <CatLinesGameScreen
        onPlayMatchSound={() => void playMatchSound()}
        onPlayFallSound={() => void playFallSound()}
        onPlayHeavyFallSound={() => void playHeavyFallSound()}
        audioMuted={audioMuted}
        onToggleAudio={() => setAudioMuted((current) => !current)}
        onExitGame={() => void handleExitGame()}
      />
    </SafeAreaProvider>
  );
}
