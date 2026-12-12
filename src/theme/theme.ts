import { createTheme } from '@mui/material/styles';

export const theme = createTheme({
  palette: {
    mode: 'dark',
    background: {
      default: '#565049',
      paper: '#e9e2cf',
    },
    primary: {
      main: '#24428f',
      contrastText: '#f6efe0',
    },
    secondary: {
      main: '#bf3b2b',
      contrastText: '#f6efe0',
    },
    error: { main: '#bf3b2b' },
    warning: { main: '#c4691a' },
    info: { main: '#22d3ee' },
    success: { main: '#4ade80' },
    text: {
      primary: '#24428f',
      secondary: 'rgba(36, 66, 143, 0.66)',
    },
  },
  typography: {
    fontFamily: "'Patrick Hand', cursive",
    h1: { fontFamily: "'Anton', sans-serif", textTransform: 'uppercase' },
    h2: { fontFamily: "'Anton', sans-serif", textTransform: 'uppercase' },
    button: {
      fontFamily: "'Anton', sans-serif",
      textTransform: 'none',
    },
  },
  shape: { borderRadius: 0 },
  components: {
    MuiButton: { styleOverrides: { root: { borderRadius: 0, boxShadow: 'none' } } },
    MuiTextField: { styleOverrides: { root: { '& .MuiOutlinedInput-root': { background: 'transparent' } } } },
  },
});
