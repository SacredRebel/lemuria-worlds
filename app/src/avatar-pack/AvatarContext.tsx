
import React, { createContext, useContext, useState, ReactNode } from 'react';

export type AvatarType = 'dicebear' | 'replicate' | 'hive' | 'readyplayerme' | 'modelslab';

export interface AvatarSettings {
  dicebear?: {
    style: string;
    seed: string;
    backgroundColor?: string;
    hairColor?: string;
    skinColor?: string;
  };
  replicate?: {
    prompt: string;
    style: string;
  };
  hive?: {
    prompt: string;
    width: number;
    height: number;
    steps: number;
  };
  readyplayerme?: {
    gender: string;
    bodyType: string;
    outfitGender: string;
  };
  modelslab?: {
    prompt: string;
    model_id: string;
    width: number;
    height: number;
    samples: number;
  };
}

export interface Avatar {
  id: string;
  url: string;
  type: AvatarType;
  settings: AvatarSettings;
  isProfilePicture: boolean;
  createdAt: string;
}

interface AvatarContextType {
  currentAvatar: Avatar | null;
  setCurrentAvatar: (avatar: Avatar | null) => void;
  selectedType: AvatarType;
  setSelectedType: (type: AvatarType) => void;
  isGenerating: boolean;
  setIsGenerating: (generating: boolean) => void;
  avatars: Avatar[];
  setAvatars: (avatars: Avatar[]) => void;
  settings: AvatarSettings;
  updateSettings: (type: AvatarType, newSettings: Partial<NonNullable<AvatarSettings[AvatarType]>>) => void;
}

const AvatarContext = createContext<AvatarContextType | undefined>(undefined);

export function AvatarProvider({ children }: { children: ReactNode }) {
  const [currentAvatar, setCurrentAvatar] = useState<Avatar | null>(null);
  const [selectedType, setSelectedType] = useState<AvatarType>('dicebear');
  const [isGenerating, setIsGenerating] = useState(false);
  const [avatars, setAvatars] = useState<Avatar[]>(() => {
    try {
      return JSON.parse(localStorage.getItem('playground-avatars') || '[]');
    } catch {
      return [];
    }
  });
  const [settings, setSettings] = useState<AvatarSettings>({
    dicebear: {
      style: 'avataaars',
      seed: '',
      backgroundColor: 'b6e3f4',
      hairColor: '724133',
      skinColor: 'fdb99b'
    },
    replicate: {
      prompt: 'professional avatar portrait',
      style: 'realistic'
    },
    hive: {
      prompt: 'professional avatar portrait',
      width: 512,
      height: 512,
      steps: 30
    },
    readyplayerme: {
      gender: 'male',
      bodyType: 'fullbody',
      outfitGender: 'masculine'
    },
    modelslab: {
      prompt: 'professional avatar portrait',
      model_id: 'realistic-vision-v13',
      width: 512,
      height: 512,
      samples: 1
    }
  });

  const updateSettings = (type: AvatarType, newSettings: Partial<NonNullable<AvatarSettings[AvatarType]>>) => {
    setSettings(prev => ({
      ...prev,
      [type]: { ...prev[type], ...newSettings }
    }));
  };

  return (
    <AvatarContext.Provider value={{
      currentAvatar,
      setCurrentAvatar,
      selectedType,
      setSelectedType,
      isGenerating,
      setIsGenerating,
      avatars,
      setAvatars,
      settings,
      updateSettings
    }}>
      {children}
    </AvatarContext.Provider>
  );
}

export function useAvatar() {
  const context = useContext(AvatarContext);
  if (context === undefined) {
    throw new Error('useAvatar must be used within an AvatarProvider');
  }
  return context;
}
