import { useState, useEffect } from 'react'

export enum Appearance {
  Auto = 'auto',
  Light = 'light', 
  Dark = 'dark',
}

export const useAppearance = () => {
  // このフックはクライアントでのみ描画されるコンポーネントから使うので、初期値としてlocalStorageを読める
  const [appearance, setAppearance] = useState<Appearance>(
    () => (localStorage.getItem('preferAppearance') as Appearance | null) ?? Appearance.Auto
  );

  useEffect(() => {
    document.documentElement.setAttribute('site-appearance', appearance)
  }, [appearance]);

  const changeAppearance = () => {
    switch (appearance) {
      case Appearance.Auto:
        setAppearance(Appearance.Light);
        localStorage.setItem('preferAppearance', Appearance.Light);
        break;
      case Appearance.Light:
        setAppearance(Appearance.Dark);
        localStorage.setItem('preferAppearance', Appearance.Dark);
        break;
      case Appearance.Dark:
        setAppearance(Appearance.Auto);
        localStorage.setItem('preferAppearance', Appearance.Auto);
        break;
    }
  };

  const getAppearanceIcon = (appearance: Appearance): string => {
    switch (appearance) {
      case Appearance.Auto:
        return '⚙️';
      case Appearance.Light:
        return '☀️';
      case Appearance.Dark:
        return '🕶️';
    }
  };

  const getAppearanceLabel = (appearance: Appearance): string => {
    switch (appearance) {
      case Appearance.Auto:
        return '表示モード: 自動';
      case Appearance.Light:
        return '表示モード: ライト';
      case Appearance.Dark:
        return '表示モード: ダーク';
    }
  };

  return {
    appearance,
    changeAppearance,
    getAppearanceIcon,
    getAppearanceLabel,
  };
};