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

function App(): React.JSX.Element {
  const [message, setMessage] = React.useState<string>('');
  const [screenIndex, setScreenIndex] = React.useState<number>(0);

  // Files added on the upload screen. Held here in memory only, because the upload screen unmounts when the user moves on.
  const importedFiles = useImportedFiles();

  // The merged log, handed from the upload screen to the reflection flow.
  const [reflectionLog, setReflectionLog] = React.useState<ConversationLog | null>(null);

  const startReflectionFlow = (log: ConversationLog): void => {
    setReflectionLog(log);
    setMessage('');
    setScreenIndex(4);
  };

  const screenComponents: React.JSX.Element[] = [
    <LoginScreen screenSetter={setScreenIndex} messageSetter={setMessage} message={message} />,
    <MainDashboardScreen screenSetter={setScreenIndex} messageSetter={setMessage} message={message} />,
    <UploadAILogScreen screenSetter={setScreenIndex} messageSetter={setMessage} message={message} files={importedFiles} onContinue={startReflectionFlow} />,
    <GoalConfigScreen screenSetter={setScreenIndex} messageSetter={setMessage} message={message} />,
    <ReflectionScreen screenSetter={setScreenIndex} log={reflectionLog} />,
    <ErrorInsertionModeScreen screenSetter={setScreenIndex} />
  ];

  return (
    <div>
      {screenComponents[screenIndex]}
    </div>
  );
}

export default App;