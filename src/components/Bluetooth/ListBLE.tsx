/* eslint-disable react-hooks/exhaustive-deps */
import React, {useCallback, useEffect, useState} from 'react';
import {FlatList, StyleSheet, Text, View} from 'react-native';
import {Peripheral} from 'react-native-ble-manager';
import ItemBLE from './ItemBLE';
import BleServiceManager from '../../services/BLEServiceManager';

export function ListBLE() {
  const bleManager = BleServiceManager.getInstance();
  const [peripherals, setPeripherals] = useState<
    Map<Peripheral['id'], Peripheral>
  >(new Map());

  useEffect(() => {
    bleManager.registerPeripheralsChangeCallback(newPeripherals => {
      console.log('✅ Callback received:', newPeripherals.size, 'devices');
      setPeripherals(new Map(newPeripherals));
    });
  }, []);

  const renderItem = useCallback(
    ({item}: {item: Peripheral}) => {
      return <ItemBLE key={item.id} item={item} />;
    },
    [Array.from(peripherals.values())],
  );

  return (
    <View style={styles.flex1}>
      <View style={styles.wrapHeader}>
        <Text style={styles.textInfo}>Select devices from the list</Text>
        <View style={styles.wrapInfoDevice}>
          <Text style={styles.textInfo}>{peripherals.size} devices</Text>
        </View>
      </View>
      <FlatList
        data={Array.from(peripherals.values()).sort((a, b) => {
          if (a.name && !b.name) return -1;
          if (!a.name && b.name) return 1;

          if (a.name && b.name) {
            return a.name.localeCompare(b.name);
          }

          return 0;
        })}
        showsVerticalScrollIndicator={false}
        style={styles.flex1}
        contentContainerStyle={styles.containerFlatlist}
        renderItem={renderItem}
        columnWrapperStyle={styles.columnWrapperStyle}
        numColumns={2}
        keyExtractor={item => item.id}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  flex1: {flex: 1},
  containerFlatlist: {gap: 8},
  columnWrapperStyle: {
    justifyContent: 'space-between',
    gap: 8,
    flex: 1,
  },
  wrapHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingBottom: 16,
    gap: 8,
  },
  textInfo: {
    textAlign: 'center',
    fontSize: 16,
    color: 'black',
  },
  wrapInfoDevice: {
    padding: 4,
    paddingHorizontal: 8,
    borderRadius: 44,
  },
});
