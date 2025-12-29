import {
  Dimensions,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import {Peripheral} from 'react-native-ble-manager';
import BleServiceManager from '../../services/BLEServiceManager';

interface ItemDeviceProps {
  item: Peripheral;
}

export const SCREEN_WIDTH = Dimensions.get('window').width;

function ItemBLE({item}: ItemDeviceProps) {
  const bleManager = BleServiceManager.getInstance();

  const onPressItem = async () => {
    if (!item.connected) {
      await bleManager.connectDevices(item);
    } else {
      await bleManager.handleDisConnectDevice(item);
    }
  };

  return (
    <TouchableOpacity
      disabled={item?.connecting}
      onPress={onPressItem}
      activeOpacity={0.7}
      style={[
        styles.item,
        {
          backgroundColor: item?.connected ? '#74c37cff' : '#aaaaaa',
        },
      ]}>
      <View style={styles.container}>
        <Text numberOfLines={1} style={styles.textInfo}>
          {item.name ?? item.id}
        </Text>
        <Text numberOfLines={1} style={styles.textInfo}>
          RSSI: {item.rssi} dBm
        </Text>
      </View>
      {item?.connected && <Text style={styles.textConnect}>Connected</Text>}
      {item?.connecting && (
        <Text style={styles.textConnecting}>Connecting</Text>
      )}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  item: {
    height: SCREEN_WIDTH * 0.3,
    flex: 1,
    padding: 8,
    borderRadius: 16,
    paddingBottom: 10,
  },
  container: {
    flexDirection: 'column',
    marginBottom: 8,
    gap: 4,
    justifyContent: 'space-between',
  },
  textInfo: {
    color: 'black',
    fontSize: 14,
  },
  textConnect: {
    color: 'red',
    fontSize: 14,
  },
  textConnecting: {
    color: '#f2cf0aff',
    fontSize: 14,
  },
});

export default ItemBLE;
