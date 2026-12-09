!define MW_MAILTO_PROGID "Software\Classes\Mailwoman.Mailto"
!define MW_CAPABILITIES "Software\Mailwoman\Desktop\Capabilities"

!macro NSIS_HOOK_POSTINSTALL
  ${If} ${RunningX64}
    SetRegView 64
  ${EndIf}
  WriteRegStr SHCTX "${MW_MAILTO_PROGID}" "" "Mailwoman email link"
  WriteRegStr SHCTX "${MW_MAILTO_PROGID}" "URL Protocol" ""
  WriteRegStr SHCTX "${MW_MAILTO_PROGID}\DefaultIcon" "" '$\"$INSTDIR\${MAINBINARYNAME}.exe$\",0'
  WriteRegStr SHCTX "${MW_MAILTO_PROGID}\shell\open\command" "" '$\"$INSTDIR\${MAINBINARYNAME}.exe$\" $\"%1$\"'
  WriteRegStr SHCTX "${MW_CAPABILITIES}" "ApplicationName" "Mailwoman"
  WriteRegStr SHCTX "${MW_CAPABILITIES}" "ApplicationDescription" "Compose email with Mailwoman"
  WriteRegStr SHCTX "${MW_CAPABILITIES}\URLAssociations" "mailto" "Mailwoman.Mailto"
  WriteRegStr SHCTX "Software\RegisteredApplications" "Mailwoman" "${MW_CAPABILITIES}"
  SetRegView lastused
!macroend

!macro NSIS_HOOK_PREUNINSTALL
  ${If} ${RunningX64}
    SetRegView 64
  ${EndIf}
  ReadRegStr $R7 SHCTX "${MW_MAILTO_PROGID}\shell\open\command" ""
  ${If} $R7 == '$\"$INSTDIR\${MAINBINARYNAME}.exe$\" $\"%1$\"'
    DeleteRegValue SHCTX "Software\RegisteredApplications" "Mailwoman"
    DeleteRegKey SHCTX "${MW_CAPABILITIES}"
    DeleteRegKey SHCTX "${MW_MAILTO_PROGID}"
  ${EndIf}
  SetRegView lastused
!macroend
