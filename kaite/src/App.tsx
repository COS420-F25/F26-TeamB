import React from 'react';
import './App.css';
import './WeFlectComponents/styles/kaite.css';
import LoginScreen from './screens/Login/LoginScreen';
import MainDashboardScreen from './screens/MainDashboard/MainDashboardScreen';
import UploadAILogScreen from './screens/UploadAILog/UploadAILogScreen';
import GoalConfigScreen from './screens/GoalConfig/GoalConfigScreen';
import ErrorInsertionModeScreen from './screens/ErrorInsertionMode/ErrorInsertionModeScreen';
import ReflectionScreen from './screens/Reflection/ReflectionScreen';
import type { ConversationLog } from './WeFlectComponents/logic/types';
import { useImportedFiles } from './WeFlectComponents/react/hooks/useImportedFiles';
import ReflectionHistoryScreen from './screens/ReflectionHistory/ReflectionHistoryScreen';
import { createReflectionHistoryStore } from './screens/ReflectionHistory/reflectionHistoryStore';

function App(): React.JSX.Element {
  const [message, setMessage] = React.useState<string>('');
  const [screenIndex, setScreenIndex] = React.useState<number>(0);
  const [userId, setUserId] = React.useState<string | null>(null);
  const [historyStore] = React.useState(() => createReflectionHistoryStore(window.localStorage));

  // Files added on the upload screen. Held here in memory only, because the upload screen unmounts when the user moves on.
  const importedFiles = useImportedFiles();

  // The merged log, handed from the upload screen to the reflection flow.
  const [reflectionLog, setReflectionLog] = React.useState<ConversationLog | null>(null);

  const startReflectionFlow = (log: ConversationLog): void => {
    setReflectionLog(log);
    setMessage('');
    setScreenIndex(4);
  };

  const logOut = (): void => {
    setUserId(null);
  };

  const screenComponents: React.JSX.Element[] = [
    <LoginScreen screenSetter={setScreenIndex} messageSetter={setMessage} message={message} onAuthenticated={setUserId} />,
    <MainDashboardScreen screenSetter={setScreenIndex} messageSetter={setMessage} message={message} onLogout={logOut} />,
    <UploadAILogScreen screenSetter={setScreenIndex} messageSetter={setMessage} message={message} files={importedFiles} onContinue={startReflectionFlow} onLogout={logOut} />,
    <GoalConfigScreen screenSetter={setScreenIndex} messageSetter={setMessage} message={message} onLogout={logOut} />,
    <ReflectionScreen screenSetter={setScreenIndex} log={reflectionLog} userId={userId} historyStore={historyStore} onLogout={logOut} />,
    <ErrorInsertionModeScreen screenSetter={setScreenIndex} />,
    <ReflectionHistoryScreen screenSetter={setScreenIndex} userId={userId} historyStore={historyStore} onLogout={logOut} />,
  ];

  return (
    <div>
      {screenComponents[screenIndex]}
    </div>
  );
}

export default App;