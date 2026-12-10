import XYCodeTabNewRight from '~icons/xycode/tab-new-right';
import RawXYCodeTabNewRight from '~icons/xycode/tab-new-right?raw';
import XYCodeTabCloseOthers from '~icons/xycode/tab-close-others';
import RawXYCodeTabCloseOthers from '~icons/xycode/tab-close-others?raw';
import XYCodeTabCloseRight from '~icons/xycode/tab-close-right';
import RawXYCodeTabCloseRight from '~icons/xycode/tab-close-right?raw';
import RiVolumeMuteLine from '~icons/ri/volume-mute-line';
import RiVolumeUpLine from '~icons/ri/volume-up-line';
import RawVolumeMuteLine from '~icons/ri/volume-mute-line?raw';
import RawVolumeUpLine from '~icons/ri/volume-up-line?raw';

import type { Component } from 'vue';
import { SIZE_PX, type IconSize } from '../iconResolver';


import XYCodeAdd from '~icons/xycode/add';
import XYCodeAddConversation from '~icons/xycode/add-conversation';
import XYCodeArchive from '~icons/xycode/archive';
import XYCodeBrowser from '~icons/xycode/browser';
import XYCodeAt from '~icons/xycode/at';
import XYCodeArrowDown from '~icons/xycode/arrow-down';
import XYCodeArrowLeft from '~icons/xycode/arrow-left';
import XYCodeArrowRight from '~icons/xycode/arrow-right';
import XYCodeArrowUp from '~icons/xycode/arrow-up';
import XYCodeCheck from '~icons/xycode/check';
import XYCodeCheckCheck from '~icons/xycode/check-check';
import XYCodeChevronDown from '~icons/xycode/chevron-down';
import XYCodeChevronRight from '~icons/xycode/chevron-right';
import XYCodeChevronUp from '~icons/xycode/chevron-up';
import XYCodeCircleCheck from '~icons/xycode/circle-check';
import XYCodeCircleCheckFilled from '~icons/xycode/circle-check-filled';
import XYCodeCircleEmpty from '~icons/xycode/circle-empty';
import XYCodeKeyArrowDown from '~icons/xycode/key-arrow-down';
import XYCodeKeyArrowLeft from '~icons/xycode/key-arrow-left';
import XYCodeKeyArrowRight from '~icons/xycode/key-arrow-right';
import XYCodeKeyArrowUp from '~icons/xycode/key-arrow-up';
import XYCodeKeyBackspace from '~icons/xycode/key-backspace';
import XYCodeKeyCommand from '~icons/xycode/key-command';
import XYCodeKeyControl from '~icons/xycode/key-control';
import XYCodeKeyEnter from '~icons/xycode/key-enter';
import XYCodeKeyOption from '~icons/xycode/key-option';
import XYCodeKeyPlus from '~icons/xycode/key-plus';
import XYCodeKeyShift from '~icons/xycode/key-shift';
import XYCodeKeyTab from '~icons/xycode/key-tab';
import XYCodeCheckboxChecked from '~icons/xycode/checkbox-checked';
import XYCodeClock from '~icons/xycode/clock';
import XYCodeClose from '~icons/xycode/close';
import XYCodeCollapse from '~icons/xycode/collapse';
import XYCodeComment from '~icons/xycode/comment';
import XYCodeCopy from '~icons/xycode/copy';
import XYCodeDarkMode from '~icons/xycode/dark-mode';
import XYCodeDownload from '~icons/xycode/download';
import XYCodeEdit from '~icons/xycode/edit';
import XYCodeExpand from '~icons/xycode/expand';
import XYCodeFile from '~icons/xycode/file';
import XYCodeFileText from '~icons/xycode/file-text';
import XYCodeFolder from '~icons/xycode/folder';
import XYCodeFolderJump from '~icons/xycode/folder-jump';
import XYCodeFolderOpen from '~icons/xycode/folder-open';
import XYCodeFolderTree from '~icons/xycode/folder-tree';
import XYCodeGenTitle from '~icons/xycode/gen-title';
import XYCodeAddFolder from '~icons/xycode/folder-plus';
import XYCodeFollowSystem from '~icons/xycode/follow-system';
import XYCodeFullAccess from '~icons/xycode/full-access';
import XYCodeGlobe from '~icons/xycode/globe';
import XYCodeGrip from '~icons/xycode/grip';
import XYCodeHand from '~icons/xycode/hand';
import XYCodeHistogram from '~icons/xycode/histogram';
import XYCodeImage from '~icons/xycode/image';
import XYCodeImageFailed from '~icons/xycode/image-failed';
import XYCodeInfo from '~icons/xycode/info';
import XYCodeKeyboard from '~icons/xycode/keyboard';
import XYCodeLeftBar from '~icons/xycode/left-panel';
import XYCodeLeftPanelExpand from '~icons/xycode/left-panel-expand';
import XYCodeRightPanel from '~icons/xycode/right-panel';
import XYCodeRightPanelExpand from '~icons/xycode/right-panel-expand';
import XYCodeLightMode from '~icons/xycode/light-mode';
import XYCodeLink from '~icons/xycode/link';
import XYCodeList from '~icons/xycode/list';
import XYCodeMail from '~icons/xycode/mail';
import XYCodeMcp from '~icons/xycode/mcp';
import XYCodePlugin from '~icons/xycode/plugin';
import XYCodeSkill from '~icons/xycode/skill';
import XYCodeSessionInfo from '~icons/xycode/session-info';
import XYCodeMinus from '~icons/xycode/minus';
import XYCodeMicroscope from '~icons/xycode/microscope';
import XYCodeModel from '~icons/xycode/model';
import XYCodeMore from '~icons/xycode/more';
import XYCodeMusic from '~icons/xycode/music';
import XYCodePause from '~icons/xycode/pause';
import XYCodePencil from '~icons/xycode/pencil';
import XYCodePlay from '~icons/xycode/play';
import XYCodePower from '~icons/xycode/power';
import XYCodeQuestion from '~icons/xycode/question';
import XYCodeBrowserPointer from '~icons/xycode/browser-pointer';
import XYCodeRobot from '~icons/xycode/robot';
import XYCodeScreenshot from '~icons/xycode/screenshot';
import XYCodeSearch from '~icons/xycode/search';
import XYCodeSend from '~icons/xycode/send';
import XYCodeSetting from '~icons/xycode/setting';
import XYCodeShieldQuestion from '~icons/xycode/shield-question';
import XYCodeSideChat from '~icons/xycode/side-chat';
import XYCodeSignIn from '~icons/xycode/sign-in';
import XYCodeSignOut from '~icons/xycode/sign-out';
import XYCodeSliders from '~icons/xycode/sliders';
import XYCodeStop from '~icons/xycode/stop';
import XYCodeTarget from '~icons/xycode/target';
import XYCodeTask from '~icons/xycode/task';
import XYCodeTerminal from '~icons/xycode/terminal';
import XYCodeServer from '~icons/xycode/server';
import XYCodeThinking from '~icons/xycode/thinking';
import XYCodeTodo from '~icons/xycode/todo';
import XYCodeTranslate from '~icons/xycode/translate';
import XYCodeTrash from '~icons/xycode/trash';
import XYCodeUndo from '~icons/xycode/undo';
import XYCodeUser from '~icons/xycode/user';
import XYCodeViewSwitch from '~icons/xycode/view-switch';
import XYCodeWarning from '~icons/xycode/warning';

import TablerPointer from '~icons/tabler/pointer';
import TablerMapPin from '~icons/tabler/map-pin';
import TablerCamera from '~icons/tabler/camera';
import TablerMicrophone from '~icons/tabler/microphone';
import TablerBell from '~icons/tabler/bell';
import TablerSquareX from '~icons/tabler/square-x';
import TablerCopyX from '~icons/tabler/copy-x';
import TablerFileSymlink from '~icons/tabler/file-symlink';
import TablerFileDiff from '~icons/tabler/file-diff';
import TablerFolderSymlink from '~icons/tabler/folder-symlink';

import TablerAdjustmentsHorizontal from '~icons/tabler/adjustments-horizontal';
import TablerArrowForwardUp from '~icons/tabler/arrow-forward-up';
import TablerArrowUpRight from '~icons/tabler/arrow-up-right';
import TablerBlur from '~icons/tabler/blur';
import TablerChevronLeft from '~icons/tabler/chevron-left';
import TablerCircle from '~icons/tabler/circle';
import TablerCircleCheck from '~icons/tabler/circle-check';
import TablerCircleDashed from '~icons/tabler/circle-dashed';
import TablerDeviceDesktop from '~icons/tabler/device-desktop';
import TablerDeviceMobile from '~icons/tabler/device-mobile';
import TablerDeviceMobileRotated from '~icons/tabler/device-mobile-rotated';
import TablerEraser from '~icons/tabler/eraser';
import TablerFlask from '~icons/tabler/flask';
import TablerGridDots from '~icons/tabler/grid-dots';
import TablerHighlight from '~icons/tabler/highlight';
import TablerHistory from '~icons/tabler/history';
import TablerLine from '~icons/tabler/line';
import TablerPaperclip from '~icons/tabler/paperclip';
import TablerPictureInPicture from '~icons/tabler/picture-in-picture';
import TablerPrinter from '~icons/tabler/printer';
import TablerSquare from '~icons/tabler/square';
import TablerTextWrap from '~icons/tabler/text-wrap';
import TablerTextWrapDisabled from '~icons/tabler/text-wrap-disabled';
import TablerTypography from '~icons/tabler/typography';
import TablerListNumbers from '~icons/tabler/list-numbers';
import TablerZoomScan from '~icons/tabler/zoom-scan';
import TablerCrosshair from '~icons/tabler/crosshair';
import TablerRefresh from '~icons/tabler/refresh';
import TablerTower from '~icons/tabler/tower';

import RiBracesLine from '~icons/ri/braces-line';
import RiCalendarCloseLine from '~icons/ri/calendar-close-line';
import RiCalendarScheduleLine from '~icons/ri/calendar-schedule-line';
import RiCalendarTodoLine from '~icons/ri/calendar-todo-line';
import RiCodeLine from '~icons/ri/code-line';
import RiEmotionLine from '~icons/ri/emotion-line';
import RiExternalLinkLine from '~icons/ri/external-link-line';
import RiEyeLine from '~icons/ri/eye-line';
import RiEyeOffLine from '~icons/ri/eye-off-line';
import RiFileAddLine from '~icons/ri/file-add-line';
import RiFlashlightLine from '~icons/ri/flashlight-line';
import RiSparklingLine from '~icons/ri/sparkling-line';
import RiFolderFill from '~icons/ri/folder-fill';
import RiGitBranchLine from '~icons/ri/git-branch-line';
import RiGitForkLine from '~icons/ri/git-fork-line';
import XYCodeGitBranchCloud from '~icons/xycode/git-branch-cloud';
import XYCodeGitForkCloud from '~icons/xycode/git-fork-cloud';
import XYCodeGitForkOff from '~icons/xycode/git-fork-off';
import RiGitMergeLine from '~icons/ri/git-merge-line';
import RiGitPullRequestLine from '~icons/ri/git-pull-request-line';
import RiNodeTree from '~icons/ri/node-tree';
import RiPushpinLine from '~icons/ri/pushpin-line';
import RiSortDesc from '~icons/ri/sort-desc';
import RiStarFill from '~icons/ri/star-fill';
import RiStarLine from '~icons/ri/star-line';
import RiToolsLine from '~icons/ri/tools-line';
import RiUnpinLine from '~icons/ri/unpin-line';

import FtTypescript from '~icons/material-icon-theme/typescript';
import FtJavascript from '~icons/material-icon-theme/javascript';
import FtVue from '~icons/material-icon-theme/vue';
import FtSvelte from '~icons/material-icon-theme/svelte';
import FtAstro from '~icons/material-icon-theme/astro';
import FtPython from '~icons/material-icon-theme/python';
import FtRuby from '~icons/material-icon-theme/ruby';
import FtGo from '~icons/material-icon-theme/go';
import FtRust from '~icons/material-icon-theme/rust';
import FtJava from '~icons/material-icon-theme/java';
import FtJar from '~icons/material-icon-theme/jar';
import FtKotlin from '~icons/material-icon-theme/kotlin';
import FtScala from '~icons/material-icon-theme/scala';
import FtSwift from '~icons/material-icon-theme/swift';
import FtC from '~icons/material-icon-theme/c';
import FtH from '~icons/material-icon-theme/h';
import FtCpp from '~icons/material-icon-theme/cpp';
import FtCsharp from '~icons/material-icon-theme/csharp';
import FtPhp from '~icons/material-icon-theme/php';
import FtConsole from '~icons/material-icon-theme/console';
import FtPowershell from '~icons/material-icon-theme/powershell';
import FtCommand from '~icons/material-icon-theme/command';
import FtDatabase from '~icons/material-icon-theme/database';
import FtGraphql from '~icons/material-icon-theme/graphql';
import FtPrisma from '~icons/material-icon-theme/prisma';
import FtHtml from '~icons/material-icon-theme/html';
import FtXml from '~icons/material-icon-theme/xml';
import FtSvg from '~icons/material-icon-theme/svg';
import FtCss from '~icons/material-icon-theme/css';
import FtSass from '~icons/material-icon-theme/sass';
import FtLess from '~icons/material-icon-theme/less';
import FtJson from '~icons/material-icon-theme/json';
import FtYaml from '~icons/material-icon-theme/yaml';
import FtToml from '~icons/material-icon-theme/toml';
import FtEditorconfig from '~icons/material-icon-theme/editorconfig';
import FtMarkdown from '~icons/material-icon-theme/markdown';
import FtMdx from '~icons/material-icon-theme/mdx';
import FtLua from '~icons/material-icon-theme/lua';
import FtR from '~icons/material-icon-theme/r';
import FtDart from '~icons/material-icon-theme/dart';
import FtZig from '~icons/material-icon-theme/zig';
import FtMakefile from '~icons/material-icon-theme/makefile';
import FtCmake from '~icons/material-icon-theme/cmake';
import FtDiff from '~icons/material-icon-theme/diff';
import FtProto from '~icons/material-icon-theme/proto';
import FtFile from '~icons/material-icon-theme/document';
import FtLog from '~icons/material-icon-theme/log';
import FtPdf from '~icons/material-icon-theme/pdf';
import FtImage from '~icons/material-icon-theme/image';
import FtAudio from '~icons/material-icon-theme/audio';
import FtVideo from '~icons/material-icon-theme/video';
import FtZip from '~icons/material-icon-theme/zip';
import FtFont from '~icons/material-icon-theme/font';
import FtExe from '~icons/material-icon-theme/exe';
import FtDll from '~icons/material-icon-theme/dll';
import FtNpm from '~icons/material-icon-theme/npm';
import FtPnpm from '~icons/material-icon-theme/pnpm';
import FtYarn from '~icons/material-icon-theme/yarn';
import FtDocker from '~icons/material-icon-theme/docker';
import FtGit from '~icons/material-icon-theme/git';
import FtReadme from '~icons/material-icon-theme/readme';
import FtLicense from '~icons/material-icon-theme/license';
import FtTsconfig from '~icons/material-icon-theme/tsconfig';
import FtJsconfig from '~icons/material-icon-theme/jsconfig';
import FtEslint from '~icons/material-icon-theme/eslint';
import FtPrettier from '~icons/material-icon-theme/prettier';
import FtVite from '~icons/material-icon-theme/vite';
import FtVitest from '~icons/material-icon-theme/vitest';
import FtWebpack from '~icons/material-icon-theme/webpack';

import RawTablerSquareX from '~icons/tabler/square-x?raw';
import RawTablerCopyX from '~icons/tabler/copy-x?raw';
import RawTablerFileSymlink from '~icons/tabler/file-symlink?raw';
import RawTablerFileDiff from '~icons/tabler/file-diff?raw';
import RawTablerFolderSymlink from '~icons/tabler/folder-symlink?raw';

import RawXYCodeAdd from '~icons/xycode/add?raw';
import RawXYCodeAddConversation from '~icons/xycode/add-conversation?raw';
import RawXYCodeArchive from '~icons/xycode/archive?raw';
import RawXYCodeBrowser from '~icons/xycode/browser?raw';
import RawXYCodeAt from '~icons/xycode/at?raw';
import RawXYCodeArrowDown from '~icons/xycode/arrow-down?raw';
import RawXYCodeArrowLeft from '~icons/xycode/arrow-left?raw';
import RawXYCodeArrowRight from '~icons/xycode/arrow-right?raw';
import RawXYCodeArrowUp from '~icons/xycode/arrow-up?raw';
import RawXYCodeCheck from '~icons/xycode/check?raw';
import RawXYCodeCheckCheck from '~icons/xycode/check-check?raw';
import RawXYCodeChevronDown from '~icons/xycode/chevron-down?raw';
import RawXYCodeChevronRight from '~icons/xycode/chevron-right?raw';
import RawXYCodeChevronUp from '~icons/xycode/chevron-up?raw';
import RawXYCodeCircleCheck from '~icons/xycode/circle-check?raw';
import RawXYCodeCircleCheckFilled from '~icons/xycode/circle-check-filled?raw';
import RawXYCodeCircleEmpty from '~icons/xycode/circle-empty?raw';
import RawXYCodeKeyArrowDown from '~icons/xycode/key-arrow-down?raw';
import RawXYCodeKeyArrowLeft from '~icons/xycode/key-arrow-left?raw';
import RawXYCodeKeyArrowRight from '~icons/xycode/key-arrow-right?raw';
import RawXYCodeKeyArrowUp from '~icons/xycode/key-arrow-up?raw';
import RawXYCodeKeyBackspace from '~icons/xycode/key-backspace?raw';
import RawXYCodeKeyCommand from '~icons/xycode/key-command?raw';
import RawXYCodeKeyControl from '~icons/xycode/key-control?raw';
import RawXYCodeKeyEnter from '~icons/xycode/key-enter?raw';
import RawXYCodeKeyOption from '~icons/xycode/key-option?raw';
import RawXYCodeKeyPlus from '~icons/xycode/key-plus?raw';
import RawXYCodeKeyShift from '~icons/xycode/key-shift?raw';
import RawXYCodeKeyTab from '~icons/xycode/key-tab?raw';
import RawXYCodeCheckboxChecked from '~icons/xycode/checkbox-checked?raw';
import RawXYCodeClock from '~icons/xycode/clock?raw';
import RawXYCodeClose from '~icons/xycode/close?raw';
import RawXYCodeCollapse from '~icons/xycode/collapse?raw';
import RawXYCodeComment from '~icons/xycode/comment?raw';
import RawXYCodeCopy from '~icons/xycode/copy?raw';
import RawXYCodeDarkMode from '~icons/xycode/dark-mode?raw';
import RawXYCodeDownload from '~icons/xycode/download?raw';
import RawXYCodeEdit from '~icons/xycode/edit?raw';
import RawXYCodeExpand from '~icons/xycode/expand?raw';
import RawXYCodeFile from '~icons/xycode/file?raw';
import RawXYCodeFileText from '~icons/xycode/file-text?raw';
import RawXYCodeFolder from '~icons/xycode/folder?raw';
import RawXYCodeFolderJump from '~icons/xycode/folder-jump?raw';
import RawXYCodeFolderOpen from '~icons/xycode/folder-open?raw';
import RawXYCodeFolderTree from '~icons/xycode/folder-tree?raw';
import RawXYCodeGenTitle from '~icons/xycode/gen-title?raw';
import RawXYCodeAddFolder from '~icons/xycode/folder-plus?raw';
import RawXYCodeFollowSystem from '~icons/xycode/follow-system?raw';
import RawXYCodeFullAccess from '~icons/xycode/full-access?raw';
import RawXYCodeGlobe from '~icons/xycode/globe?raw';
import RawXYCodeGrip from '~icons/xycode/grip?raw';
import RawXYCodeHand from '~icons/xycode/hand?raw';
import RawXYCodeHistogram from '~icons/xycode/histogram?raw';
import RawXYCodeImage from '~icons/xycode/image?raw';
import RawXYCodeImageFailed from '~icons/xycode/image-failed?raw';
import RawXYCodeInfo from '~icons/xycode/info?raw';
import RawXYCodeKeyboard from '~icons/xycode/keyboard?raw';
import RawXYCodeLeftBar from '~icons/xycode/left-panel?raw';
import RawXYCodeLeftPanelExpand from '~icons/xycode/left-panel-expand?raw';
import RawXYCodeRightPanel from '~icons/xycode/right-panel?raw';
import RawXYCodeRightPanelExpand from '~icons/xycode/right-panel-expand?raw';
import RawXYCodeLightMode from '~icons/xycode/light-mode?raw';
import RawXYCodeLink from '~icons/xycode/link?raw';
import RawXYCodeList from '~icons/xycode/list?raw';
import RawXYCodeMail from '~icons/xycode/mail?raw';
import RawXYCodeMcp from '~icons/xycode/mcp?raw';
import RawXYCodePlugin from '~icons/xycode/plugin?raw';
import RawXYCodeSkill from '~icons/xycode/skill?raw';
import RawXYCodeSessionInfo from '~icons/xycode/session-info?raw';
import RawXYCodeMinus from '~icons/xycode/minus?raw';
import RawXYCodeMicroscope from '~icons/xycode/microscope?raw';
import RawXYCodeModel from '~icons/xycode/model?raw';
import RawXYCodeMore from '~icons/xycode/more?raw';
import RawXYCodeMusic from '~icons/xycode/music?raw';
import RawXYCodePause from '~icons/xycode/pause?raw';
import RawXYCodePencil from '~icons/xycode/pencil?raw';
import RawXYCodePlay from '~icons/xycode/play?raw';
import RawXYCodePower from '~icons/xycode/power?raw';
import RawXYCodeQuestion from '~icons/xycode/question?raw';
import RawXYCodeBrowserPointer from '~icons/xycode/browser-pointer?raw';
import RawXYCodeRobot from '~icons/xycode/robot?raw';
import RawXYCodeScreenshot from '~icons/xycode/screenshot?raw';
import RawXYCodeSearch from '~icons/xycode/search?raw';
import RawXYCodeSend from '~icons/xycode/send?raw';
import RawXYCodeSetting from '~icons/xycode/setting?raw';
import RawXYCodeShieldQuestion from '~icons/xycode/shield-question?raw';
import RawXYCodeSideChat from '~icons/xycode/side-chat?raw';
import RawXYCodeSignIn from '~icons/xycode/sign-in?raw';
import RawXYCodeSignOut from '~icons/xycode/sign-out?raw';
import RawXYCodeSliders from '~icons/xycode/sliders?raw';
import RawXYCodeStop from '~icons/xycode/stop?raw';
import RawXYCodeTarget from '~icons/xycode/target?raw';
import RawXYCodeTask from '~icons/xycode/task?raw';
import RawXYCodeTerminal from '~icons/xycode/terminal?raw';
import RawXYCodeServer from '~icons/xycode/server?raw';
import RawXYCodeThinking from '~icons/xycode/thinking?raw';
import RawXYCodeTodo from '~icons/xycode/todo?raw';
import RawXYCodeTranslate from '~icons/xycode/translate?raw';
import RawXYCodeTrash from '~icons/xycode/trash?raw';
import RawXYCodeUndo from '~icons/xycode/undo?raw';
import RawXYCodeUser from '~icons/xycode/user?raw';
import RawXYCodeViewSwitch from '~icons/xycode/view-switch?raw';
import RawXYCodeWarning from '~icons/xycode/warning?raw';

import RawTablerPointer from '~icons/tabler/pointer?raw';
import RawTablerMapPin from '~icons/tabler/map-pin?raw';
import RawTablerCamera from '~icons/tabler/camera?raw';
import RawTablerMicrophone from '~icons/tabler/microphone?raw';
import RawTablerBell from '~icons/tabler/bell?raw';
import RawTablerAdjustmentsHorizontal from '~icons/tabler/adjustments-horizontal?raw';
import RawTablerArrowForwardUp from '~icons/tabler/arrow-forward-up?raw';
import RawTablerArrowUpRight from '~icons/tabler/arrow-up-right?raw';
import RawTablerBlur from '~icons/tabler/blur?raw';
import RawTablerChevronLeft from '~icons/tabler/chevron-left?raw';
import RawTablerCircle from '~icons/tabler/circle?raw';
import RawTablerCircleCheck from '~icons/tabler/circle-check?raw';
import RawTablerCircleDashed from '~icons/tabler/circle-dashed?raw';
import RawTablerDeviceDesktop from '~icons/tabler/device-desktop?raw';
import RawTablerDeviceMobile from '~icons/tabler/device-mobile?raw';
import RawTablerDeviceMobileRotated from '~icons/tabler/device-mobile-rotated?raw';
import RawTablerEraser from '~icons/tabler/eraser?raw';
import RawTablerFlask from '~icons/tabler/flask?raw';
import RawTablerGridDots from '~icons/tabler/grid-dots?raw';
import RawTablerHighlight from '~icons/tabler/highlight?raw';
import RawTablerHistory from '~icons/tabler/history?raw';
import RawTablerLine from '~icons/tabler/line?raw';
import RawTablerPaperclip from '~icons/tabler/paperclip?raw';
import RawTablerPictureInPicture from '~icons/tabler/picture-in-picture?raw';
import RawTablerPrinter from '~icons/tabler/printer?raw';
import RawTablerSquare from '~icons/tabler/square?raw';
import RawTablerTextWrap from '~icons/tabler/text-wrap?raw';
import RawTablerTextWrapDisabled from '~icons/tabler/text-wrap-disabled?raw';
import RawTablerTypography from '~icons/tabler/typography?raw';
import RawTablerListNumbers from '~icons/tabler/list-numbers?raw';
import RawTablerZoomScan from '~icons/tabler/zoom-scan?raw';
import RawTablerCrosshair from '~icons/tabler/crosshair?raw';
import RawTablerRefresh from '~icons/tabler/refresh?raw';
import RawTablerTower from '~icons/tabler/tower?raw';

import RawBracesLine from '~icons/ri/braces-line?raw';
import RawCalendarCloseLine from '~icons/ri/calendar-close-line?raw';
import RawCalendarScheduleLine from '~icons/ri/calendar-schedule-line?raw';
import RawCalendarTodoLine from '~icons/ri/calendar-todo-line?raw';
import RawCodeLine from '~icons/ri/code-line?raw';
import RawEmotionLine from '~icons/ri/emotion-line?raw';
import RawExternalLinkLine from '~icons/ri/external-link-line?raw';
import RawEyeLine from '~icons/ri/eye-line?raw';
import RawEyeOffLine from '~icons/ri/eye-off-line?raw';
import RawFileAddLine from '~icons/ri/file-add-line?raw';
import RawFlashlightLine from '~icons/ri/flashlight-line?raw';
import RawSparklingLine from '~icons/ri/sparkling-line?raw';
import RawFolderFill from '~icons/ri/folder-fill?raw';
import RawGitBranchLine from '~icons/ri/git-branch-line?raw';
import RawGitForkLine from '~icons/ri/git-fork-line?raw';
import RawXYCodeGitBranchCloud from '~icons/xycode/git-branch-cloud?raw';
import RawXYCodeGitForkCloud from '~icons/xycode/git-fork-cloud?raw';
import RawXYCodeGitForkOff from '~icons/xycode/git-fork-off?raw';
import RawGitMergeLine from '~icons/ri/git-merge-line?raw';
import RawGitPullRequestLine from '~icons/ri/git-pull-request-line?raw';
import RawNodeTree from '~icons/ri/node-tree?raw';
import RawPushpinLine from '~icons/ri/pushpin-line?raw';
import RawSortDesc from '~icons/ri/sort-desc?raw';
import RawStarFill from '~icons/ri/star-fill?raw';
import RawStarLine from '~icons/ri/star-line?raw';
import RawToolsLine from '~icons/ri/tools-line?raw';
import RawUnpinLine from '~icons/ri/unpin-line?raw';

import RawFtTypescript from '~icons/material-icon-theme/typescript?raw';
import RawFtJavascript from '~icons/material-icon-theme/javascript?raw';
import RawFtVue from '~icons/material-icon-theme/vue?raw';
import RawFtSvelte from '~icons/material-icon-theme/svelte?raw';
import RawFtAstro from '~icons/material-icon-theme/astro?raw';
import RawFtPython from '~icons/material-icon-theme/python?raw';
import RawFtRuby from '~icons/material-icon-theme/ruby?raw';
import RawFtGo from '~icons/material-icon-theme/go?raw';
import RawFtRust from '~icons/material-icon-theme/rust?raw';
import RawFtJava from '~icons/material-icon-theme/java?raw';
import RawFtJar from '~icons/material-icon-theme/jar?raw';
import RawFtKotlin from '~icons/material-icon-theme/kotlin?raw';
import RawFtScala from '~icons/material-icon-theme/scala?raw';
import RawFtSwift from '~icons/material-icon-theme/swift?raw';
import RawFtC from '~icons/material-icon-theme/c?raw';
import RawFtH from '~icons/material-icon-theme/h?raw';
import RawFtCpp from '~icons/material-icon-theme/cpp?raw';
import RawFtCsharp from '~icons/material-icon-theme/csharp?raw';
import RawFtPhp from '~icons/material-icon-theme/php?raw';
import RawFtConsole from '~icons/material-icon-theme/console?raw';
import RawFtPowershell from '~icons/material-icon-theme/powershell?raw';
import RawFtCommand from '~icons/material-icon-theme/command?raw';
import RawFtDatabase from '~icons/material-icon-theme/database?raw';
import RawFtGraphql from '~icons/material-icon-theme/graphql?raw';
import RawFtPrisma from '~icons/material-icon-theme/prisma?raw';
import RawFtHtml from '~icons/material-icon-theme/html?raw';
import RawFtXml from '~icons/material-icon-theme/xml?raw';
import RawFtSvg from '~icons/material-icon-theme/svg?raw';
import RawFtCss from '~icons/material-icon-theme/css?raw';
import RawFtSass from '~icons/material-icon-theme/sass?raw';
import RawFtLess from '~icons/material-icon-theme/less?raw';
import RawFtJson from '~icons/material-icon-theme/json?raw';
import RawFtYaml from '~icons/material-icon-theme/yaml?raw';
import RawFtToml from '~icons/material-icon-theme/toml?raw';
import RawFtEditorconfig from '~icons/material-icon-theme/editorconfig?raw';
import RawFtMarkdown from '~icons/material-icon-theme/markdown?raw';
import RawFtMdx from '~icons/material-icon-theme/mdx?raw';
import RawFtLua from '~icons/material-icon-theme/lua?raw';
import RawFtR from '~icons/material-icon-theme/r?raw';
import RawFtDart from '~icons/material-icon-theme/dart?raw';
import RawFtZig from '~icons/material-icon-theme/zig?raw';
import RawFtMakefile from '~icons/material-icon-theme/makefile?raw';
import RawFtCmake from '~icons/material-icon-theme/cmake?raw';
import RawFtDiff from '~icons/material-icon-theme/diff?raw';
import RawFtProto from '~icons/material-icon-theme/proto?raw';
import RawFtFile from '~icons/material-icon-theme/document?raw';
import RawFtLog from '~icons/material-icon-theme/log?raw';
import RawFtPdf from '~icons/material-icon-theme/pdf?raw';
import RawFtImage from '~icons/material-icon-theme/image?raw';
import RawFtAudio from '~icons/material-icon-theme/audio?raw';
import RawFtVideo from '~icons/material-icon-theme/video?raw';
import RawFtZip from '~icons/material-icon-theme/zip?raw';
import RawFtFont from '~icons/material-icon-theme/font?raw';
import RawFtExe from '~icons/material-icon-theme/exe?raw';
import RawFtDll from '~icons/material-icon-theme/dll?raw';
import RawFtNpm from '~icons/material-icon-theme/npm?raw';
import RawFtPnpm from '~icons/material-icon-theme/pnpm?raw';
import RawFtYarn from '~icons/material-icon-theme/yarn?raw';
import RawFtDocker from '~icons/material-icon-theme/docker?raw';
import RawFtGit from '~icons/material-icon-theme/git?raw';
import RawFtReadme from '~icons/material-icon-theme/readme?raw';
import RawFtLicense from '~icons/material-icon-theme/license?raw';
import RawFtTsconfig from '~icons/material-icon-theme/tsconfig?raw';
import RawFtJsconfig from '~icons/material-icon-theme/jsconfig?raw';
import RawFtEslint from '~icons/material-icon-theme/eslint?raw';
import RawFtPrettier from '~icons/material-icon-theme/prettier?raw';
import RawFtVite from '~icons/material-icon-theme/vite?raw';
import RawFtVitest from '~icons/material-icon-theme/vitest?raw';
import RawFtWebpack from '~icons/material-icon-theme/webpack?raw';

export type IconName =
  | 'volume-off'
  | 'volume'
  | 'plus'
  | 'chat-new'
  | 'calendar-close'
  | 'calendar-schedule'
  | 'calendar-todo'
  | 'tab-close-others'
  | 'tab-close-right'
  | 'tab-close'
  | 'tabs-close-all'
  | 'close'
  | 'check'
  | 'check-check'
  | 'circle-check'
  | 'circle-check-filled'
  | 'circle-empty'
  | 'key-arrow-down'
  | 'key-arrow-left'
  | 'key-arrow-right'
  | 'key-arrow-up'
  | 'key-backspace'
  | 'key-command'
  | 'key-control'
  | 'key-enter'
  | 'key-option'
  | 'key-plus'
  | 'key-shift'
  | 'key-tab'
  | 'checkbox-checked'
  | 'state-open'
  | 'state-done'
  | 'archive'
  | 'browser'
  | 'at'
  | 'pointer'
  | 'shape-square'
  | 'shape-circle'
  | 'line'
  | 'arrow-up-right'
  | 'highlight'
  | 'typography'
  | 'grid-dots'
  | 'blur'
  | 'eraser'
  | 'redo'
  | 'screenshot'
  | 'search'
  | 'session-info'
  | 'copy'
  | 'text-wrap'
  | 'text-wrap-disabled'
  | 'list-numbers'
  | 'refresh'
  | 'link'
  | 'external-link'
  | 'pip'
  | 'download'
  | 'map-pin'
  | 'camera'
  | 'microphone'
  | 'bell'
  | 'printer'
  | 'zoom-scan'
  | 'crosshair'
  | 'history'
  | 'undo'
  | 'send'
  | 'image'
  | 'settings'
  | 'sliders'
  | 'light-mode'
  | 'dark-mode'
  | 'follow-system'
  | 'log-in'
  | 'log-out'
  | 'hand'
  | 'full-access'
  | 'shield-question'
  | 'side-chat'
  | 'chevron-down'
  | 'chevron-right'
  | 'chevron-left'
  | 'chevron-up'
  | 'arrow-up'
  | 'arrow-down'
  | 'arrow-right'
  | 'arrow-left'
  | 'minus'
  | 'microscope'
  | 'flask'
  | 'panel-collapse'
  | 'panel-collapse-right'
  | 'panel-expand'
  | 'panel-expand-right'
  | 'expand'
  | 'collapse'
  | 'list'
  | 'view-switch'
  | 'tree-view'
  | 'sort'
  | 'grip'
  | 'session-admin'
  | 'folder'
  | 'folder-closed'
  | 'folder-jump'
  | 'folder-plus'
  | 'folder-solid'
  | 'folder-tree'
  | 'folder-symlink'
  | 'file'
  | 'file-symlink'
  | 'file-diff'
  | 'file-text'
  | 'file-edit'
  | 'file-plus'
  | 'file-off'
  | 'attachment'
  | 'image-off'
  | 'eye'
  | 'eye-off'
  | 'code'
  | 'terminal'
  | 'server'
  | 'device-desktop'
  | 'device-mobile'
  | 'device-rotate'
  | 'pencil'
  | 'tool'
  | 'glob'
  | 'globe'
  | 'translate'
  | 'check-list'
  | 'mcp'
  | 'plugin'
  | 'skill'
  | 'bolt'
  | 'keyboard'
  | 'trash'
  | 'git-fork'
  | 'git-fork-cloud'
  | 'git-fork-off'
  | 'git-branch-cloud'
  | 'worktree-branch'
  | 'git-merge'
  | 'git-pull-request'
  | 'message'
  | 'mail'
  | 'user'
  | 'info'
  | 'help-circle'
  | 'alert-triangle'
  | 'clock'
  | 'tab-new-right'
  | 'browser-pointer'
  | 'robot'
  | 'sparkles'
  | 'sparkling'
  | 'tower'
  | 'gen-title'
  | 'histogram'
  | 'music'
  | 'emoji'
  | 'target'
  | 'pause'
  | 'play'
  | 'power'
  | 'pin'
  | 'stop'
  | 'star'
  | 'star-outline'
  | 'unpin'
  | 'dots-horizontal'
  | 'model'
  | 'thinking'
  | 'ft-typescript'
  | 'ft-javascript'
  | 'ft-vue'
  | 'ft-svelte'
  | 'ft-astro'
  | 'ft-python'
  | 'ft-ruby'
  | 'ft-go'
  | 'ft-rust'
  | 'ft-java'
  | 'ft-jar'
  | 'ft-kotlin'
  | 'ft-scala'
  | 'ft-swift'
  | 'ft-c'
  | 'ft-h'
  | 'ft-cpp'
  | 'ft-csharp'
  | 'ft-php'
  | 'ft-console'
  | 'ft-powershell'
  | 'ft-command'
  | 'ft-database'
  | 'ft-graphql'
  | 'ft-prisma'
  | 'ft-html'
  | 'ft-xml'
  | 'ft-svg'
  | 'ft-css'
  | 'ft-sass'
  | 'ft-less'
  | 'ft-json'
  | 'ft-yaml'
  | 'ft-toml'
  | 'ft-editorconfig'
  | 'ft-markdown'
  | 'ft-mdx'
  | 'ft-lua'
  | 'ft-r'
  | 'ft-dart'
  | 'ft-zig'
  | 'ft-makefile'
  | 'ft-cmake'
  | 'ft-diff'
  | 'ft-proto'
  | 'ft-file'
  | 'ft-log'
  | 'ft-pdf'
  | 'ft-image'
  | 'ft-audio'
  | 'ft-video'
  | 'ft-zip'
  | 'ft-font'
  | 'ft-exe'
  | 'ft-dll'
  | 'ft-npm'
  | 'ft-pnpm'
  | 'ft-yarn'
  | 'ft-docker'
  | 'ft-git'
  | 'ft-readme'
  | 'ft-license'
  | 'ft-tsconfig'
  | 'ft-jsconfig'
  | 'ft-eslint'
  | 'ft-prettier'
  | 'ft-vite'
  | 'ft-vitest'
  | 'ft-webpack';

export { SIZE_PX, type IconSize } from '../iconResolver';

export interface IconEntry {
  component: Component;
  svg: string;
}

function entry(component: Component, svg: string): IconEntry {
  return { component, svg };
}

export const ICONS: Record<IconName, IconEntry> = {
  'volume-off': entry(RiVolumeMuteLine, RawVolumeMuteLine),
  volume: entry(RiVolumeUpLine, RawVolumeUpLine),
  plus: entry(XYCodeAdd, RawXYCodeAdd),
  'chat-new': entry(XYCodeAddConversation, RawXYCodeAddConversation),
  'calendar-close': entry(RiCalendarCloseLine, RawCalendarCloseLine),
  'calendar-schedule': entry(RiCalendarScheduleLine, RawCalendarScheduleLine),
  'calendar-todo': entry(RiCalendarTodoLine, RawCalendarTodoLine),
  'tab-close-others': entry(XYCodeTabCloseOthers, RawXYCodeTabCloseOthers),
  'tab-close-right': entry(XYCodeTabCloseRight, RawXYCodeTabCloseRight),
  'tab-close': entry(TablerSquareX, RawTablerSquareX),
  'tabs-close-all': entry(TablerCopyX, RawTablerCopyX),
  close: entry(XYCodeClose, RawXYCodeClose),
  check: entry(XYCodeCheck, RawXYCodeCheck),
  'check-check': entry(XYCodeCheckCheck, RawXYCodeCheckCheck),
  'circle-check': entry(XYCodeCircleCheck, RawXYCodeCircleCheck),
  'circle-check-filled': entry(XYCodeCircleCheckFilled, RawXYCodeCircleCheckFilled),
  'circle-empty': entry(XYCodeCircleEmpty, RawXYCodeCircleEmpty),
  'key-arrow-down': entry(XYCodeKeyArrowDown, RawXYCodeKeyArrowDown),
  'key-arrow-left': entry(XYCodeKeyArrowLeft, RawXYCodeKeyArrowLeft),
  'key-arrow-right': entry(XYCodeKeyArrowRight, RawXYCodeKeyArrowRight),
  'key-arrow-up': entry(XYCodeKeyArrowUp, RawXYCodeKeyArrowUp),
  'key-backspace': entry(XYCodeKeyBackspace, RawXYCodeKeyBackspace),
  'key-command': entry(XYCodeKeyCommand, RawXYCodeKeyCommand),
  'key-control': entry(XYCodeKeyControl, RawXYCodeKeyControl),
  'key-enter': entry(XYCodeKeyEnter, RawXYCodeKeyEnter),
  'key-option': entry(XYCodeKeyOption, RawXYCodeKeyOption),
  'key-plus': entry(XYCodeKeyPlus, RawXYCodeKeyPlus),
  'key-shift': entry(XYCodeKeyShift, RawXYCodeKeyShift),
  'key-tab': entry(XYCodeKeyTab, RawXYCodeKeyTab),
  'checkbox-checked': entry(XYCodeCheckboxChecked, RawXYCodeCheckboxChecked),
  'state-open': entry(TablerCircleDashed, RawTablerCircleDashed),
  'state-done': entry(TablerCircleCheck, RawTablerCircleCheck),
  archive: entry(XYCodeArchive, RawXYCodeArchive),
  browser: entry(XYCodeBrowser, RawXYCodeBrowser),
  at: entry(XYCodeAt, RawXYCodeAt),
  pointer: entry(TablerPointer, RawTablerPointer),
  'shape-square': entry(TablerSquare, RawTablerSquare),
  'shape-circle': entry(TablerCircle, RawTablerCircle),
  line: entry(TablerLine, RawTablerLine),
  'arrow-up-right': entry(TablerArrowUpRight, RawTablerArrowUpRight),
  highlight: entry(TablerHighlight, RawTablerHighlight),
  typography: entry(TablerTypography, RawTablerTypography),
  'grid-dots': entry(TablerGridDots, RawTablerGridDots),
  blur: entry(TablerBlur, RawTablerBlur),
  eraser: entry(TablerEraser, RawTablerEraser),
  redo: entry(TablerArrowForwardUp, RawTablerArrowForwardUp),
  screenshot: entry(XYCodeScreenshot, RawXYCodeScreenshot),
  search: entry(XYCodeSearch, RawXYCodeSearch),
  'session-info': entry(XYCodeSessionInfo, RawXYCodeSessionInfo),
  copy: entry(XYCodeCopy, RawXYCodeCopy),
  'tab-new-right': entry(XYCodeTabNewRight, RawXYCodeTabNewRight),

  'text-wrap': entry(TablerTextWrap, RawTablerTextWrap),
  'text-wrap-disabled': entry(TablerTextWrapDisabled, RawTablerTextWrapDisabled),
  'list-numbers': entry(TablerListNumbers, RawTablerListNumbers),
  'refresh': entry(TablerRefresh, RawTablerRefresh),
  link: entry(XYCodeLink, RawXYCodeLink),
  'external-link': entry(RiExternalLinkLine, RawExternalLinkLine),
  pip: entry(TablerPictureInPicture, RawTablerPictureInPicture),
  download: entry(XYCodeDownload, RawXYCodeDownload),
  'map-pin': entry(TablerMapPin, RawTablerMapPin),
  'camera': entry(TablerCamera, RawTablerCamera),
  'microphone': entry(TablerMicrophone, RawTablerMicrophone),
  'bell': entry(TablerBell, RawTablerBell),
  printer: entry(TablerPrinter, RawTablerPrinter),
  'zoom-scan': entry(TablerZoomScan, RawTablerZoomScan),
  crosshair: entry(TablerCrosshair, RawTablerCrosshair),
  history: entry(TablerHistory, RawTablerHistory),
  undo: entry(XYCodeUndo, RawXYCodeUndo),
  send: entry(XYCodeSend, RawXYCodeSend),
  image: entry(XYCodeImage, RawXYCodeImage),
  settings: entry(XYCodeSetting, RawXYCodeSetting),
  sliders: entry(XYCodeSliders, RawXYCodeSliders),
  'light-mode': entry(XYCodeLightMode, RawXYCodeLightMode),
  'dark-mode': entry(XYCodeDarkMode, RawXYCodeDarkMode),
  'follow-system': entry(XYCodeFollowSystem, RawXYCodeFollowSystem),
  'log-in': entry(XYCodeSignIn, RawXYCodeSignIn),
  'log-out': entry(XYCodeSignOut, RawXYCodeSignOut),
  hand: entry(XYCodeHand, RawXYCodeHand),
  'full-access': entry(XYCodeFullAccess, RawXYCodeFullAccess),
  'shield-question': entry(XYCodeShieldQuestion, RawXYCodeShieldQuestion),
  'side-chat': entry(XYCodeSideChat, RawXYCodeSideChat),
  'chevron-down': entry(XYCodeChevronDown, RawXYCodeChevronDown),
  'chevron-right': entry(XYCodeChevronRight, RawXYCodeChevronRight),
  'chevron-left': entry(TablerChevronLeft, RawTablerChevronLeft),
  'chevron-up': entry(XYCodeChevronUp, RawXYCodeChevronUp),
  'arrow-up': entry(XYCodeArrowUp, RawXYCodeArrowUp),
  'arrow-down': entry(XYCodeArrowDown, RawXYCodeArrowDown),
  'arrow-right': entry(XYCodeArrowRight, RawXYCodeArrowRight),
  'arrow-left': entry(XYCodeArrowLeft, RawXYCodeArrowLeft),
  minus: entry(XYCodeMinus, RawXYCodeMinus),
  microscope: entry(XYCodeMicroscope, RawXYCodeMicroscope),
  flask: entry(TablerFlask, RawTablerFlask),
  'panel-collapse': entry(XYCodeLeftBar, RawXYCodeLeftBar),
  'panel-collapse-right': entry(XYCodeRightPanel, RawXYCodeRightPanel),
  'panel-expand': entry(XYCodeLeftPanelExpand, RawXYCodeLeftPanelExpand),
  'panel-expand-right': entry(XYCodeRightPanelExpand, RawXYCodeRightPanelExpand),
  expand: entry(XYCodeExpand, RawXYCodeExpand),
  collapse: entry(XYCodeCollapse, RawXYCodeCollapse),
  list: entry(XYCodeList, RawXYCodeList),
  'view-switch': entry(XYCodeViewSwitch, RawXYCodeViewSwitch),
  'tree-view': entry(RiNodeTree, RawNodeTree),
  sort: entry(RiSortDesc, RawSortDesc),
  grip: entry(XYCodeGrip, RawXYCodeGrip),
  'session-admin': entry(TablerAdjustmentsHorizontal, RawTablerAdjustmentsHorizontal),
  folder: entry(XYCodeFolderOpen, RawXYCodeFolderOpen),
  'folder-closed': entry(XYCodeFolder, RawXYCodeFolder),
  'folder-jump': entry(XYCodeFolderJump, RawXYCodeFolderJump),
  'folder-plus': entry(XYCodeAddFolder, RawXYCodeAddFolder),
  'folder-solid': entry(RiFolderFill, RawFolderFill),
  'folder-tree': entry(XYCodeFolderTree, RawXYCodeFolderTree),
  'folder-symlink': entry(TablerFolderSymlink, RawTablerFolderSymlink),
  file: entry(XYCodeFile, RawXYCodeFile),
  'file-symlink': entry(TablerFileSymlink, RawTablerFileSymlink),
  'file-diff': entry(TablerFileDiff, RawTablerFileDiff),
  'file-text': entry(XYCodeFileText, RawXYCodeFileText),
  'file-edit': entry(XYCodeEdit, RawXYCodeEdit),
  'file-plus': entry(RiFileAddLine, RawFileAddLine),
  'file-off': entry(XYCodeFile, RawXYCodeFile),
  attachment: entry(TablerPaperclip, RawTablerPaperclip),
  'image-off': entry(XYCodeImageFailed, RawXYCodeImageFailed),
  eye: entry(RiEyeLine, RawEyeLine),
  'eye-off': entry(RiEyeOffLine, RawEyeOffLine),
  code: entry(RiCodeLine, RawCodeLine),
  terminal: entry(XYCodeTerminal, RawXYCodeTerminal),
  server: entry(XYCodeServer, RawXYCodeServer),
  'device-desktop': entry(TablerDeviceDesktop, RawTablerDeviceDesktop),
  'device-mobile': entry(TablerDeviceMobile, RawTablerDeviceMobile),
  'device-rotate': entry(TablerDeviceMobileRotated, RawTablerDeviceMobileRotated),
  pencil: entry(XYCodePencil, RawXYCodePencil),
  tool: entry(RiToolsLine, RawToolsLine),
  glob: entry(RiBracesLine, RawBracesLine),
  globe: entry(XYCodeGlobe, RawXYCodeGlobe),
  translate: entry(XYCodeTranslate, RawXYCodeTranslate),
  'check-list': entry(XYCodeTodo, RawXYCodeTodo),
  mcp: entry(XYCodeMcp, RawXYCodeMcp),
  plugin: entry(XYCodePlugin, RawXYCodePlugin),
  skill: entry(XYCodeSkill, RawXYCodeSkill),
  bolt: entry(RiFlashlightLine, RawFlashlightLine),
  sparkling: entry(RiSparklingLine, RawSparklingLine),
  keyboard: entry(XYCodeKeyboard, RawXYCodeKeyboard),
  trash: entry(XYCodeTrash, RawXYCodeTrash),
  'git-fork': entry(RiGitForkLine, RawGitForkLine),
  'git-fork-cloud': entry(XYCodeGitForkCloud, RawXYCodeGitForkCloud),
  'git-fork-off': entry(XYCodeGitForkOff, RawXYCodeGitForkOff),
  'git-branch-cloud': entry(XYCodeGitBranchCloud, RawXYCodeGitBranchCloud),
  'worktree-branch': entry(RiGitBranchLine, RawGitBranchLine),
  'git-merge': entry(RiGitMergeLine, RawGitMergeLine),
  'git-pull-request': entry(RiGitPullRequestLine, RawGitPullRequestLine),
  message: entry(XYCodeComment, RawXYCodeComment),
  mail: entry(XYCodeMail, RawXYCodeMail),
  user: entry(XYCodeUser, RawXYCodeUser),
  info: entry(XYCodeInfo, RawXYCodeInfo),
  'help-circle': entry(XYCodeQuestion, RawXYCodeQuestion),
  'alert-triangle': entry(XYCodeWarning, RawXYCodeWarning),
  clock: entry(XYCodeClock, RawXYCodeClock),
  'browser-pointer': entry(XYCodeBrowserPointer, RawXYCodeBrowserPointer),
  robot: entry(XYCodeRobot, RawXYCodeRobot),
  sparkles: entry(XYCodeTask, RawXYCodeTask),
  tower: entry(TablerTower, RawTablerTower),
  'gen-title': entry(XYCodeGenTitle, RawXYCodeGenTitle),
  histogram: entry(XYCodeHistogram, RawXYCodeHistogram),
  music: entry(XYCodeMusic, RawXYCodeMusic),
  emoji: entry(RiEmotionLine, RawEmotionLine),
  target: entry(XYCodeTarget, RawXYCodeTarget),
  pause: entry(XYCodePause, RawXYCodePause),
  play: entry(XYCodePlay, RawXYCodePlay),
  power: entry(XYCodePower, RawXYCodePower),
  pin: entry(RiPushpinLine, RawPushpinLine),
  stop: entry(XYCodeStop, RawXYCodeStop),
  star: entry(RiStarFill, RawStarFill),
  'star-outline': entry(RiStarLine, RawStarLine),
  unpin: entry(RiUnpinLine, RawUnpinLine),
  'dots-horizontal': entry(XYCodeMore, RawXYCodeMore),
  model: entry(XYCodeModel, RawXYCodeModel),
  thinking: entry(XYCodeThinking, RawXYCodeThinking),
  'ft-typescript': entry(FtTypescript, RawFtTypescript),
  'ft-javascript': entry(FtJavascript, RawFtJavascript),
  'ft-vue': entry(FtVue, RawFtVue),
  'ft-svelte': entry(FtSvelte, RawFtSvelte),
  'ft-astro': entry(FtAstro, RawFtAstro),
  'ft-python': entry(FtPython, RawFtPython),
  'ft-ruby': entry(FtRuby, RawFtRuby),
  'ft-go': entry(FtGo, RawFtGo),
  'ft-rust': entry(FtRust, RawFtRust),
  'ft-java': entry(FtJava, RawFtJava),
  'ft-jar': entry(FtJar, RawFtJar),
  'ft-kotlin': entry(FtKotlin, RawFtKotlin),
  'ft-scala': entry(FtScala, RawFtScala),
  'ft-swift': entry(FtSwift, RawFtSwift),
  'ft-c': entry(FtC, RawFtC),
  'ft-h': entry(FtH, RawFtH),
  'ft-cpp': entry(FtCpp, RawFtCpp),
  'ft-csharp': entry(FtCsharp, RawFtCsharp),
  'ft-php': entry(FtPhp, RawFtPhp),
  'ft-console': entry(FtConsole, RawFtConsole),
  'ft-powershell': entry(FtPowershell, RawFtPowershell),
  'ft-command': entry(FtCommand, RawFtCommand),
  'ft-database': entry(FtDatabase, RawFtDatabase),
  'ft-graphql': entry(FtGraphql, RawFtGraphql),
  'ft-prisma': entry(FtPrisma, RawFtPrisma),
  'ft-html': entry(FtHtml, RawFtHtml),
  'ft-xml': entry(FtXml, RawFtXml),
  'ft-svg': entry(FtSvg, RawFtSvg),
  'ft-css': entry(FtCss, RawFtCss),
  'ft-sass': entry(FtSass, RawFtSass),
  'ft-less': entry(FtLess, RawFtLess),
  'ft-json': entry(FtJson, RawFtJson),
  'ft-yaml': entry(FtYaml, RawFtYaml),
  'ft-toml': entry(FtToml, RawFtToml),
  'ft-editorconfig': entry(FtEditorconfig, RawFtEditorconfig),
  'ft-markdown': entry(FtMarkdown, RawFtMarkdown),
  'ft-mdx': entry(FtMdx, RawFtMdx),
  'ft-lua': entry(FtLua, RawFtLua),
  'ft-r': entry(FtR, RawFtR),
  'ft-dart': entry(FtDart, RawFtDart),
  'ft-zig': entry(FtZig, RawFtZig),
  'ft-makefile': entry(FtMakefile, RawFtMakefile),
  'ft-cmake': entry(FtCmake, RawFtCmake),
  'ft-diff': entry(FtDiff, RawFtDiff),
  'ft-proto': entry(FtProto, RawFtProto),
  'ft-file': entry(FtFile, RawFtFile),
  'ft-log': entry(FtLog, RawFtLog),
  'ft-pdf': entry(FtPdf, RawFtPdf),
  'ft-image': entry(FtImage, RawFtImage),
  'ft-audio': entry(FtAudio, RawFtAudio),
  'ft-video': entry(FtVideo, RawFtVideo),
  'ft-zip': entry(FtZip, RawFtZip),
  'ft-font': entry(FtFont, RawFtFont),
  'ft-exe': entry(FtExe, RawFtExe),
  'ft-dll': entry(FtDll, RawFtDll),
  'ft-npm': entry(FtNpm, RawFtNpm),
  'ft-pnpm': entry(FtPnpm, RawFtPnpm),
  'ft-yarn': entry(FtYarn, RawFtYarn),
  'ft-docker': entry(FtDocker, RawFtDocker),
  'ft-git': entry(FtGit, RawFtGit),
  'ft-readme': entry(FtReadme, RawFtReadme),
  'ft-license': entry(FtLicense, RawFtLicense),
  'ft-tsconfig': entry(FtTsconfig, RawFtTsconfig),
  'ft-jsconfig': entry(FtJsconfig, RawFtJsconfig),
  'ft-eslint': entry(FtEslint, RawFtEslint),
  'ft-prettier': entry(FtPrettier, RawFtPrettier),
  'ft-vite': entry(FtVite, RawFtVite),
  'ft-vitest': entry(FtVitest, RawFtVitest),
  'ft-webpack': entry(FtWebpack, RawFtWebpack),
};

export function getIcon(name: IconName): IconEntry {
  return ICONS[name];
}

function applySize(svg: string, px: number): string {
  return svg
    .replace(/<svg\b[^>]*>/, (tag) => tag.replace(/\s(?:width|height)="[^"]*"/g, ''))
    .replace(/^<svg\b/, `<svg class="kw-icon" width="${px}" height="${px}" aria-hidden="true"`);
}

export function iconSvg(name: IconName, size: IconSize = 'md'): string {
  const entry = ICONS[name];
  if (!entry) return '';
  return applySize(entry.svg, SIZE_PX[size]);
}
