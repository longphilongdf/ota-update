/**
 * Sample React Native App
 * https://github.com/facebook/react-native
 *
 * @format
 */

import React from 'react';
import {SafeAreaView, StyleSheet, Text, TouchableOpacity} from 'react-native';
import BleServiceManager from './src/services/BLEServiceManager';
import {useBLE} from './src/hooks/useBLE';
import {ListBLE} from './src/components/Bluetooth/ListBLE';

function App(): React.JSX.Element {
  const bleManager = BleServiceManager.getInstance();
  const {isScanning} = useBLE();

  const onPressScan = () => {
    bleManager.handleCheckPressed();
  };

  React.useEffect(() => {
    // Initialize BLE manager
    bleManager.initialize();
    // Clean up on unmount
    return () => {
      bleManager.cleanup();
    };
  }, [bleManager]);

  return (
    <SafeAreaView style={styles.container}>
      <Text>Open up App.tsx to start working on your app!</Text>

      <TouchableOpacity onPress={onPressScan} style={styles.sectionContainer}>
        <Text style={styles.sectionTitle}>
          {isScanning ? 'Scanning' : 'Start Scan'}
        </Text>
      </TouchableOpacity>
      <ListBLE />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 16,
    flex: 1,
  },
  sectionContainer: {
    marginTop: 32,
    paddingHorizontal: 24,
    width: '100%',
    height: 50,
    backgroundColor: 'blue',
    justifyContent: 'center',
    alignItems: 'center',
  },
  sectionTitle: {
    fontSize: 24,
    fontWeight: '600',
    color: 'white',
  },
  sectionDescription: {
    marginTop: 8,
    fontSize: 18,
    fontWeight: '400',
  },
  highlight: {
    fontWeight: '700',
  },
});

export default App;
