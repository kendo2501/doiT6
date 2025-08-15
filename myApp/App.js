import React from "react";
import { Provider } from "react-redux";
import { store } from "./reduxToolKit/store";
import AdmissionScreen from "./screens/AdmissionScreen";

export default function App() {
  return (
    <Provider store={store}>
      <AdmissionScreen />
    </Provider>
  );
}
