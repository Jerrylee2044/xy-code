Unicode true
!include "LogicLib.nsh"
!define APP_EXECUTABLE_FILENAME "XY Code.exe"
!include "${PROTOCOL_INCLUDE}"

Name "Protocol registration test"
OutFile "${TEST_OUTPUT}"
RequestExecutionLevel user
SilentInstall silent
InstallDir "$TEMP\XYCode Protocol Test"
Var installMode

Section
  SetShellVarContext current
  StrCpy $installMode "current"
  !ifdef TEST_UNINSTALL
    !insertmacro uninstallXYCodeProtocol
  !else
    !insertmacro installXYCodeProtocol
  !endif
SectionEnd
