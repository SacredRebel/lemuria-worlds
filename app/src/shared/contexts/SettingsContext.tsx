
import React, { createContext, useContext, useState, useEffect } from 'react';

interface SettingsContextType {
  settings: {
    // User Profile
    username: string;
    email: string;
    
    // Globe Settings
    globeRotationSpeed: number;
    nodeSize: number;
    showConnections: boolean;
    autoRotate: boolean;
    
    // Voice Agent
    voiceEnabled: boolean;
    micSensitivity: number;
    voiceLanguage: string;
    aiPersonality: string;
    aiModel: string;
    
    // UI Preferences
    reducedMotion: boolean;
    highContrast: boolean;
    
    // Integrations
    metamaskConnected: boolean;
    tradingViewAPI: boolean;
    elevenLabsAPI: boolean;
    
    // Notifications
    priceAlerts: boolean;
    portfolioUpdates: boolean;
    newAssets: boolean;
    
    // Performance
    renderQuality: string;
    backgroundEffects: boolean;
  };
  updateSetting: <K extends keyof SettingsContextType['settings']>(key: K, value: SettingsContextType['settings'][K]) => void;
  applyGlobeSettings: () => void;
}

const defaultSettings = {
  username: 'User',
  email: 'user@example.com',
  globeRotationSpeed: 1,
  nodeSize: 5,
  showConnections: true,
  autoRotate: true,
  voiceEnabled: true,
  micSensitivity: 7,
  voiceLanguage: 'en-US',
  aiPersonality: 'friendly',
  aiModel: 'openai/gpt-4o-mini',
  reducedMotion: false,
  highContrast: false,
  metamaskConnected: false,
  tradingViewAPI: false,
  elevenLabsAPI: false,
  priceAlerts: true,
  portfolioUpdates: true,
  newAssets: false,
  renderQuality: 'high',
  backgroundEffects: true,
};

const SettingsContext = createContext<SettingsContextType | undefined>(undefined);

export const SettingsProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [settings, setSettings] = useState(defaultSettings);

  useEffect(() => {
    const savedSettings = localStorage.getItem('app-settings');
    if (savedSettings) {
      try {
        const parsed = JSON.parse(savedSettings);
        setSettings({ ...defaultSettings, ...parsed });
      } catch (error) {
        console.error('Error parsing saved settings:', error);
      }
    }
  }, []);

  const updateSetting = <K extends keyof SettingsContextType['settings']>(key: K, value: SettingsContextType['settings'][K]) => {
    const newSettings = { ...settings, [key]: value };
    setSettings(newSettings);
    localStorage.setItem('app-settings', JSON.stringify(newSettings));
    
    // Dispatch custom event for globe settings
    if (['globeRotationSpeed', 'nodeSize', 'showConnections', 'autoRotate'].includes(key)) {
      window.dispatchEvent(new CustomEvent('globeSettingsChanged', { 
        detail: { key, value, settings: newSettings } 
      }));
    }
  };

  const applyGlobeSettings = () => {
    window.dispatchEvent(new CustomEvent('applyGlobeSettings', { 
      detail: settings 
    }));
  };

  return (
    <SettingsContext.Provider value={{ settings, updateSetting, applyGlobeSettings }}>
      {children}
    </SettingsContext.Provider>
  );
};

export const useSettings = () => {
  const context = useContext(SettingsContext);
  if (context === undefined) {
    throw new Error('useSettings must be used within a SettingsProvider');
  }
  return context;
};
