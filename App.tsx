// /**
//  * Sample React Native App
//  * https://github.com/facebook/react-native
//  *
//  * @format
//  */

// import React from 'react';
// import {
//   Dimensions,
//   SafeAreaView,
//   StyleSheet,
//   Text,
//   TouchableOpacity,
// } from 'react-native';
// import BleServiceManager from './src/services/BLEServiceManager';
// import {useBLE} from './src/hooks/useBLE';

// function App(): React.JSX.Element {
//   const bleManager = BleServiceManager.getInstance();
//   const {isScanning} = useBLE();

//   const onPressScan = () => {
//     bleManager.handleCheckPressed();
//   };

//   React.useEffect(() => {
//     // Initialize BLE manager
//     bleManager.initialize();
//     // Clean up on unmount
//     return () => {
//       bleManager.cleanup();
//     };
//   }, [bleManager]);

//   return (
//     <SafeAreaView>
//       <Text>Open up App.tsx to start working on your app!</Text>

//       <TouchableOpacity onPress={onPressScan} style={styles.sectionContainer}>
//         <Text style={styles.sectionTitle}>
//           {isScanning ? 'Scanning' : 'Start Scan'}
//         </Text>
//       </TouchableOpacity>
//     </SafeAreaView>
//   );
// }

// const styles = StyleSheet.create({
//   sectionContainer: {
//     marginTop: 32,
//     paddingHorizontal: 24,
//     width: Dimensions.get('window').width,
//     height: 50,
//     backgroundColor: 'blue',
//     justifyContent: 'center',
//     alignItems: 'center',
//   },
//   sectionTitle: {
//     fontSize: 24,
//     fontWeight: '600',
//     color: 'white',
//   },
//   sectionDescription: {
//     marginTop: 8,
//     fontSize: 18,
//     fontWeight: '400',
//   },
//   highlight: {
//     fontWeight: '700',
//   },
// });

// export default App;

/* eslint-disable react-native/no-inline-styles */
import React from 'react';
import {HotUpdater, getUpdateSource} from '@hot-updater/react-native';
import {Modal, Text, View} from 'react-native';

function App() {
  return (
    <View
      style={{
        flex: 1,
        padding: 20,
        borderRadius: 10,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: 'white',
      }}>
      <Text
        style={{
          fontSize: 38,
          fontWeight: 600,
        }}>
        Hello World
      </Text>
    </View>
  );
}

export default HotUpdater.wrap({
  source: getUpdateSource(
    'https://dqvspxadbxohthzzjjdh.supabase.co/functions/v1/update-server',
    {
      updateStrategy: 'appVersion', // or "fingerprint"
    },
  ),
  requestHeaders: {
    // if you want to use the request headers, you can add them here
  },
  fallbackComponent: ({progress, status}) => (
    <Modal transparent visible={true}>
      <View
        style={{
          flex: 1,
          padding: 20,
          borderRadius: 10,
          justifyContent: 'center',
          alignItems: 'center',
          backgroundColor: 'rgba(0, 0, 0, 0.5)',
        }}>
        {/* You can put a splash image here. */}

        <Text style={{color: 'white', fontSize: 20, fontWeight: 'bold'}}>
          {status === 'UPDATING' ? 'Updating...' : 'Checking for Update...'}
        </Text>
        {progress > 0 ? (
          <Text style={{color: 'white', fontSize: 20, fontWeight: 'bold'}}>
            {Math.round(progress * 100)}%
          </Text>
        ) : null}
      </View>
    </Modal>
  ),
})(App);
