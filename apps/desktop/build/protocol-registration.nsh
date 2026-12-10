!ifndef XY_CODE_PROTOCOL_REGISTRY_KEY
  !define XY_CODE_PROTOCOL_REGISTRY_KEY "Software\Classes\xy-code"
!endif
!ifndef XY_CODE_PROTOCOL_DESCRIPTION
  !define XY_CODE_PROTOCOL_DESCRIPTION "URL:XY Code Protocol"
!endif

!macro registerXYCodeProtocol ROOT
  WriteRegStr ${ROOT} "${XY_CODE_PROTOCOL_REGISTRY_KEY}" "" "${XY_CODE_PROTOCOL_DESCRIPTION}"
  WriteRegStr ${ROOT} "${XY_CODE_PROTOCOL_REGISTRY_KEY}" "URL Protocol" ""
  WriteRegStr ${ROOT} "${XY_CODE_PROTOCOL_REGISTRY_KEY}\DefaultIcon" "" '"$INSTDIR\${APP_EXECUTABLE_FILENAME}",0'
  WriteRegStr ${ROOT} "${XY_CODE_PROTOCOL_REGISTRY_KEY}\shell\open\command" "" '"$INSTDIR\${APP_EXECUTABLE_FILENAME}" "%1"'
!macroend

!macro unregisterXYCodeProtocol ROOT
  ReadRegStr $R0 ${ROOT} "${XY_CODE_PROTOCOL_REGISTRY_KEY}\shell\open\command" ""
  ${If} $R0 == '"$INSTDIR\${APP_EXECUTABLE_FILENAME}" "%1"'
    DeleteRegKey ${ROOT} "${XY_CODE_PROTOCOL_REGISTRY_KEY}"
  ${EndIf}
!macroend

!macro installXYCodeProtocol
  !insertmacro registerXYCodeProtocol SHELL_CONTEXT
  ${If} $installMode == "all"
    !insertmacro registerXYCodeProtocol HKCU
  ${EndIf}
  System::Call 'shell32::SHChangeNotify(i 0x08000000, i 0, p 0, p 0)'
!macroend

!macro uninstallXYCodeProtocol
  !insertmacro unregisterXYCodeProtocol SHELL_CONTEXT
  ${If} $installMode == "all"
    !insertmacro unregisterXYCodeProtocol HKCU
  ${EndIf}
  System::Call 'shell32::SHChangeNotify(i 0x08000000, i 0, p 0, p 0)'
!macroend
