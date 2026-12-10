import RawFile from '~icons/xycode/file?raw';
import RawFolderOpen from '~icons/xycode/folder-open?raw';
import RawSkill from '~icons/xycode/skill?raw';
import RawCopy from '~icons/xycode/copy?raw';
import RawCheck from '~icons/xycode/check?raw';
import RawExternalLinkLine from '~icons/ri/external-link-line?raw';
import RawTarget from '~icons/xycode/target?raw';
import RawEdit from '~icons/xycode/edit?raw';
import RawClose from '~icons/xycode/close?raw';
import RawPaperclip from '~icons/tabler/paperclip?raw';
import RawImage from '~icons/xycode/image?raw';
import RawVideoLine from '~icons/ri/video-line?raw';
import RawExpand from '~icons/xycode/expand?raw';
import RawChatQuoteLine from '~icons/ri/chat-quote-line?raw';
import RawBrowser from '~icons/xycode/browser?raw';
import RawFileText from '~icons/xycode/file-text?raw';
import RawComment from '~icons/xycode/comment?raw';

type IconName = 'file' | 'folder' | 'skill' | 'session' | 'copy' | 'check' | 'external-link' | 'target' | 'file-edit' | 'close' | 'attachment' | 'image' | 'video' | 'fullscreen' | 'quote' | 'browser' | 'text';
type IconSize = 'sm' | 'md' | 'lg';

const SIZE_PX: Record<IconSize, number> = { sm: 14, md: 16, lg: 20 };

const RAW: Record<IconName, string> = {
  file: RawFile,
  folder: RawFolderOpen,
  skill: RawSkill,
  session: RawComment,
  copy: RawCopy,
  check: RawCheck,
  'external-link': RawExternalLinkLine,
  target: RawTarget,
  'file-edit': RawEdit,
  close: RawClose,
  attachment: RawPaperclip,
  image: RawImage,
  video: RawVideoLine,
  fullscreen: RawExpand,
  quote: RawChatQuoteLine,
  browser: RawBrowser,
  text: RawFileText,
};

export function iconSvg(name: IconName, size: IconSize = 'md'): string {
  const px = SIZE_PX[size];
  return RAW[name]
    .replace(/<svg\b[^>]*>/, (tag) => tag.replace(/\s(?:width|height)="[^"]*"/g, ''))
    .replace(/^<svg\b/, `<svg class="kw-icon" width="${px}" height="${px}" aria-hidden="true"`)
    .replace(/>\s+</g, '><')
    .trim();
}
