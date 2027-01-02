// The home scene must be ready before the first visible frame.
declare namespace astroHTML.JSX {
  interface ScriptHTMLAttributes {
    blocking?: 'render'
  }
}
