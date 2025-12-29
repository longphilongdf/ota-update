import BleManager, {
  BleDisconnectPeripheralEvent,
  BleManagerDidUpdateValueForCharacteristicEvent,
  BleState,
  Peripheral,
} from 'react-native-ble-manager';
import {Platform, PermissionsAndroid, Alert, Linking} from 'react-native';
import {
  isLocationEnabled,
  promptForEnableLocationIfNeeded,
} from 'react-native-android-location-enabler';
import {
  check,
  openSettings,
  PERMISSIONS,
  RESULTS,
} from 'react-native-permissions';
import {sleep} from '../utils/utils';
import {
  BLE_PERMISSION_MESSAGE,
  BLUE_PERMISSION_TITLE,
  LOCATION_PERMISSION_MESSAGE,
  LOCATION_PERMISSION_TITLE,
} from '../constants.ts/string';

const SECONDS_TO_SCAN_FOR = 5;
const ALLOW_DUPLICATES = false;

declare module 'react-native-ble-manager' {
  // enrich local contract with custom state properties needed by App.tsx
  interface Peripheral {
    connected?: boolean;
    connecting?: boolean;
  }
}

class BleServiceManager {
  private static instance: BleServiceManager;
  private isScanning: boolean = false;
  private isConnecting: boolean = false;
  private isStarted: boolean = false;
  private peripherals: Map<Peripheral['id'], Peripheral> = new Map();
  private listPeripherals: Peripheral[] = [];
  private isPressDisconnect: boolean = false;
  private listeners: any[] = [];
  private deviceSelected: Peripheral | null = null;
  private isBluetoothEnabled: boolean = false;
  private onStartBLE: ((state: boolean) => void) | null = null;
  private onGrantedBLE: ((state: boolean) => void) | null = null;
  private onScanningBLE: ((state: boolean) => void) | null = null;
  private onBluetoothEnabled: ((state: boolean) => void) | null = null;
  private onPeripheralsChange:
    | ((peripherals: Map<Peripheral['id'], Peripheral>) => void)
    | null = null;

  private isGrantedBLE: boolean = false;

  public static getInstance(): BleServiceManager {
    if (!BleServiceManager.instance) {
      BleServiceManager.instance = new BleServiceManager();
    }
    return BleServiceManager.instance;
  }

  // Initialize BLE manager
  public async initialize(): Promise<void> {
    try {
      await BleManager.start({showAlert: false});
      console.log('BleManager started.');
      this.isStarted = true;
      if (this.onStartBLE) {
        this.onStartBLE(this.isStarted);
      }
      this.setupEventListeners();
      await this.checkBLE();
      await this.requestBLEPermission();
    } catch (error) {
      console.error('unexpected error starting BleManager.', error);
    }
  }

  private setupEventListeners(): void {
    this.listeners = [
      BleManager.onDiscoverPeripheral(this.handleDiscoverPeripheral.bind(this)),
      BleManager.onCompanionPeripheral(this.handleCompanionScan.bind(this)),
      BleManager.onStopScan(this.handleStopScan.bind(this)),
      BleManager.onConnectPeripheral(this.handleConnectPeripheral.bind(this)),
      BleManager.onDidUpdateState(this.handleDidUpdateState.bind(this)),
      BleManager.onDidUpdateValueForCharacteristic(
        this.handleUpdateValueForCharacteristic.bind(this),
      ),
      BleManager.onDisconnectPeripheral(
        this.handleDisconnectedPeripheral.bind(this),
      ),
    ];
  }

  public registerPeripheralsChangeCallback(
    callback: (peripherals: Map<Peripheral['id'], Peripheral>) => void,
  ): void {
    this.onPeripheralsChange = callback;
  }

  public cleanup(): void {
    console.log('[BleServiceManager] cleaning up. Removing listeners...');
    for (const listener of this.listeners) {
      listener.remove();
    }
  }

  //Start scanning for peripherals
  public async startScan(
    timeScan: number = SECONDS_TO_SCAN_FOR,
  ): Promise<void> {
    console.log('[startScan] requested to start scan...', this.isScanning);
    if (!this.isScanning) {
      // reset found peripherals before scan
      this.peripherals = new Map<Peripheral['id'], Peripheral>();
      this.listPeripherals = [];
      try {
        const state = await BleManager.checkState();
        console.log('[startScan] BLE state:', state);
        if (state === BleState.On) {
          this.setIsScanning(true);
          console.log('[startScan] starting scan...');
          await BleManager.scan(
            ['99e25549-481f-490c-87c3-7d5042f16bc7'],
            timeScan,
            ALLOW_DUPLICATES,
          );
          console.log('[startScan] scan promise returned successfully.');
        } else {
          await this.requestBLEPermission();
        }
      } catch (error) {
        console.error('[startScan] ble scan error thrown', error);
      }
    }
  }

  //Disconnect from peripheral
  public async handleDisconnectedPeripheral(
    event: BleDisconnectPeripheralEvent,
  ): Promise<void> {
    console.log(
      `[handleDisconnectedPeripheral][${event.peripheral}] disconnected.`,
    );
    //if disconect it will redirect device list
    this.setPeripherals({id: event.peripheral, connected: false});
  }

  public async handleDisConnectDevice(device?: Peripheral): Promise<void> {
    try {
      const peripheral = device ?? this.deviceSelected;
      if (peripheral) {
        await BleManager.disconnect(peripheral.id);

        this.setPeripherals({
          id: peripheral.id,
          connected: false,
          connecting: false,
        });
      }
    } catch (error) {
      console.error('Failed to Disconnect device:', error);
    }
  }

  public async requestBLEPermission(): Promise<void> {
    await sleep(700);
    const state = await BleManager.checkState();
    const isEnable = state === BleState.On;

    if (!isEnable) {
      if (Platform.OS === 'ios') {
        BleManager.start({showAlert: true});
      } else {
        BleManager.enableBluetooth();
      }
    }

    if (!this.isGrantedBLE) {
      if (Platform.OS === 'ios') {
        await this.handleIOSPermissions();
      } else {
        await this.handleAndroidPermissions();
      }
    }
  }

  private async handleIOSPermissions(): Promise<void> {
    try {
      const result = await check(PERMISSIONS.IOS.BLUETOOTH);
      switch (result) {
        case RESULTS.BLOCKED:
          Alert.alert(BLUE_PERMISSION_TITLE, BLE_PERMISSION_MESSAGE, [
            {
              text: 'Settings',
              onPress: () => {
                Linking.openSettings();
              },
            },
            {
              text: 'Close',
              onPress: () => {
                this.isGrantedBLE = false;
                if (this.onGrantedBLE) {
                  this.onGrantedBLE(this.isGrantedBLE);
                }
              },
            },
          ]);
          break;
        default:
          this.isGrantedBLE = true;
          if (this.onGrantedBLE) {
            this.onGrantedBLE(this.isGrantedBLE);
          }
          break;
      }
    } catch (error) {
      this.isGrantedBLE = false;
      if (this.onGrantedBLE) {
        this.onGrantedBLE(this.isGrantedBLE);
      }
    }
  }

  private async handleAndroidPermissions(): Promise<void> {
    if (Platform.OS === 'android' && Platform.Version >= 31) {
      const result = await PermissionsAndroid.requestMultiple([
        PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
        PermissionsAndroid.PERMISSIONS.BLUETOOTH_SCAN,
        PermissionsAndroid.PERMISSIONS.BLUETOOTH_CONNECT,
      ]);

      if (result) {
        this.isGrantedBLE = true;
        if (this.onGrantedBLE) {
          this.onGrantedBLE(this.isGrantedBLE);
        }
      } else {
        this.isGrantedBLE = false;
        if (this.onGrantedBLE) {
          this.onGrantedBLE(this.isGrantedBLE);
        }
      }
    } else if (Platform.OS === 'android' && Platform.Version >= 23) {
      const checkResult = await PermissionsAndroid.check(
        PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
      );

      if (checkResult) {
        this.isGrantedBLE = true;
        if (this.onGrantedBLE) {
          this.onGrantedBLE(this.isGrantedBLE);
        }
      } else {
        const requestResult = await PermissionsAndroid.request(
          PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
        );

        if (requestResult === 'granted') {
          this.isGrantedBLE = true;
          if (this.onGrantedBLE) {
            this.onGrantedBLE(this.isGrantedBLE);
          }
        } else {
          Alert.alert(LOCATION_PERMISSION_TITLE, LOCATION_PERMISSION_MESSAGE, [
            {
              text: 'Settings',
              onPress: () => {
                openSettings();
                this.isGrantedBLE = true;
                if (this.onGrantedBLE) {
                  this.onGrantedBLE(this.isGrantedBLE);
                }
              },
            },
            {
              text: 'Close',
              onPress: () => {
                this.isGrantedBLE = false;
                if (this.onGrantedBLE) {
                  this.onGrantedBLE(this.isGrantedBLE);
                }
              },
            },
          ]);
        }
      }
    }
  }

  public async handleCheckPressed(): Promise<void> {
    if (Platform.OS !== 'android') {
      return this.startScan();
    }

    const checkEnabled = await isLocationEnabled();
    if (checkEnabled) {
      return this.startScan();
    }

    const enableResult = await promptForEnableLocationIfNeeded();
    if (enableResult) {
      this.startScan();
    }
  }

  private handleConnectPeripheral(event: any): void {
    console.log(`[handleConnectPeripheral][${event.peripheral}] connected.`);
  }

  private async checkBLE(): Promise<void> {
    const state = await BleManager.checkState();
    const isEnable = state === BleState.On;
    this.isBluetoothEnabled = isEnable;
    if (this.onBluetoothEnabled) {
      this.onBluetoothEnabled(this.isBluetoothEnabled);
    }
  }

  private async handleStopScan(): Promise<void> {
    this.setIsScanning(false);
    console.log('[handleStopScan] scan is stopped.');
    BleManager.getDiscoveredPeripherals().then(devices => {
      console.log('Discovered peripherals:', devices);
    });
  }

  private handleDiscoverPeripheral(peripheral: Peripheral): void {
    this.peripherals.set(peripheral.id, peripheral);
    this.listPeripherals = Array.from(this.peripherals.values());
    console.log(this.listPeripherals, 'Discovered Peripheral', peripheral);

    if (this.onPeripheralsChange) {
      console.log(this.listPeripherals, 'Discovered Peripheral2', peripheral);

      this.onPeripheralsChange(this.peripherals);
    }
  }

  private handleCompanionScan(peripheral: Peripheral): void {
    this.peripherals.set(peripheral.id, peripheral);
    this.listPeripherals = Array.from(this.peripherals.values());
    console.log(this.listPeripherals, 'Discovered Peripheral', peripheral);

    if (this.onPeripheralsChange) {
      this.onPeripheralsChange(this.peripherals);
    }
  }

  private handleUpdateValueForCharacteristic(
    data: BleManagerDidUpdateValueForCharacteristicEvent,
  ): void {
    console.log(data, 'Received data from ' + data.peripheral);
  }

  private async handleDidUpdateState({
    state,
  }: {
    state: BleState;
  }): Promise<void> {
    const isEnable = state === BleState.On;
    this.isBluetoothEnabled = isEnable;
    if (this.onBluetoothEnabled) {
      this.onBluetoothEnabled(this.isBluetoothEnabled);
    }
  }

  public setPeripherals({
    id,
    connected = undefined,
    connecting = undefined,
  }: {
    id: string;
    connected?: boolean | undefined;
    connecting?: boolean | undefined;
  }): void {
    let p = this.peripherals.get(id);
    if (p) {
      if (connected !== undefined) {
        p.connected = connected;
      }
      if (connecting !== undefined) {
        p.connecting = connecting;
      }
      this.peripherals.set(id, p);
    }
    if (this.onPeripheralsChange) {
      this.onPeripheralsChange(new Map(this.peripherals));
    }
  }

  public setIsScanning(value: boolean): void {
    this.isScanning = value;
    if (this.onScanningBLE) {
      this.onScanningBLE(value);
    }
  }

  public get isScanningState(): boolean {
    return this.isScanning;
  }

  //array Peripheral Connect
  public async connectPeripherals(
    peripheralArray: Peripheral[],
  ): Promise<void> {
    try {
      this.isConnecting = true;
      // Process peripherals sequentially to avoid potential BLE connection conflicts
      for (const peripheral of peripheralArray) {
        try {
          if (peripheral) {
            this.setPeripherals({id: peripheral.id, connecting: true});
            await BleManager.connect(peripheral.id);
            console.debug(`[connectPeripherals][${peripheral.id}] connected.`);

            //Try createBond (next version)
            // await BleManager.createBond(peripheral.id);

            // before retrieving services, it is often a good idea to let bonding & connection finish properly
            await sleep(900);
            try {
              // /* Test read current RSSI value, retrieve services first */
              const peripheralData = await BleManager.retrieveServices(
                peripheral.id,
              );
              console.debug(
                `[connectPeripherals][${peripheral.id}] retrieved peripheral services`,
                peripheralData,
              );
            } catch (error) {
              this.setPeripherals({id: peripheral.id, connecting: false});
            }

            const rssi = await BleManager.readRSSI(peripheral.id);
            console.debug(
              `[connectPeripherals][${peripheral.id}] retrieved current RSSI value: ${rssi}.`,
            );

            this.setPeripherals({
              id: peripheral.id,
              connecting: false,
              connected: true,
            });
          }
        } catch (error) {
          console.error(
            `[connectPeripherals][${peripheral.id}] connection error`,
            error,
          );
          this.setPeripherals({
            id: peripheral.id,
            connecting: false,
            connected: false,
          });
        }
      }
    } catch (error) {
      console.error('[connectPeripherals] error', error);
    } finally {
      this.isConnecting = false;
    }
  }

  public async connectDevices(device: Peripheral): Promise<void> {
    await this.connectPeripherals([device]);
  }

  public getPeripheralsList(): Peripheral[] {
    return this.listPeripherals;
  }

  public registerScanningChangeCallback(
    callback: (state: boolean) => void,
  ): void {
    this.onScanningBLE = callback;
  }
}

export default BleServiceManager;
