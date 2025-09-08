import React from 'react';
import BleServiceManager from '../services/BLEServiceManager';

export const useBLE = () => {
  const bleManager = BleServiceManager.getInstance();
  const [isScanning, setIsScanning] = React.useState<boolean>(false);

  React.useEffect(() => {
    bleManager.registerScanningChangeCallback(setIsScanning);
  }, [bleManager]);

  return {isScanning};
};
