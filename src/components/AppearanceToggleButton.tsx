import { useAppearance } from './hooks/useAppearance';

const AppearanceToggleButton = () => {
  const { appearance, changeAppearance, getAppearanceIcon, getAppearanceLabel } = useAppearance();
  
  const label = getAppearanceLabel(appearance);

  return (
    <button type="button" onClick={changeAppearance} aria-label={label} title={label}>
      {getAppearanceIcon(appearance)}
    </button>
  );
};

export default AppearanceToggleButton;