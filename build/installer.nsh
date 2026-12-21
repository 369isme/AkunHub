; AkunHub: recreate shortcuts on every install/update so the outside
; (desktop / Start Menu) logo really changes. Windows caches shortcut
; icons by target path, so the new shortcut points at a versioned icon
; file shipped in resources, and the shell icon cache is refreshed.
!macro customInstall
  Delete "$DESKTOP\AkunHub.lnk"
  CreateShortCut "$DESKTOP\AkunHub.lnk" "$INSTDIR\AkunHub.exe" "" "$INSTDIR\resources\akunhub-shield-1.5.28.ico" 0
  Delete "$SMPROGRAMS\AkunHub.lnk"
  CreateShortCut "$SMPROGRAMS\AkunHub.lnk" "$INSTDIR\AkunHub.exe" "" "$INSTDIR\resources\akunhub-shield-1.5.28.ico" 0
  ; Tell Explorer the association/icon changed (SHCNE_ASSOCCHANGED)
  System::Call 'shell32::SHChangeNotify(i 0x08000000, i 0, i 0, i 0)'
  ; Refresh the Windows icon cache
  ExecWait '"$SYSDIR\ie4uinit.exe" -show'
!macroend

!macro customUnInstall
  Delete "$DESKTOP\AkunHub.lnk"
  Delete "$SMPROGRAMS\AkunHub.lnk"
  System::Call 'shell32::SHChangeNotify(i 0x08000000, i 0, i 0, i 0)'
!macroend
