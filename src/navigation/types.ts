export type AuthStackParamList = {
  Login: undefined;
  Register: undefined;
};

export type TabParamList = {
  Journal: undefined;
  Map: undefined;
  Profile: undefined;
};

export type RootStackParamList = {
  Tabs: undefined;
  EntryDetail: { id: string };
  EntryForm: { id?: string } | undefined;
  Settings: undefined;
};
