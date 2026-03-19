import React from 'react';
import { ThemeProvider as RestyleThemeProvider } from '@shopify/restyle';
import theme from './theme';

interface Props {
  children: React.ReactNode;
}

export const ThemeProvider: React.FC<Props> = ({ children }) => {
  return <RestyleThemeProvider theme={theme}>{children}</RestyleThemeProvider>;
};
