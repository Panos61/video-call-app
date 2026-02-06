import { useState, useRef, useEffect, useCallback } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useParams } from 'react-router-dom';
import {
  ChevronLeft,
  ChevronRight,
  SendHorizonalIcon,
  SettingsIcon,
  ImagePlusIcon,
} from 'lucide-react';
import Cookie from 'js-cookie';
import { getMe } from '@/api/client';
import { BASE_WS_URL } from '@/utils/constants';
import { usePreferencesCtx } from '@/context';

import { Kbd, KbdGroup } from '@/components/ui/kbd';
import { Switch } from '@/components/ui/switch';
import { Separator } from '@/components/ui/separator';
import Message from './components/message';
import Sidebar from '../sidebar';

interface Props {
  open: boolean;
  onClose: () => void;
}

export interface InboundMessage {
  id: string;
  senderId?: string;
  username?: string;
  payload: string;
  timestamp: number;
  isCommand?: boolean;
}

interface OutboundMessage {
  senderId?: string;
  username?: string;
  payload: string;
  expiration: number;
  isCommand?: boolean;
}

const Chat = ({ open, onClose }: Props) => {
  const { isChatExpanded, setIsChatExpanded } = usePreferencesCtx();
  const { id: roomID } = useParams<{ id: string }>();

  const [messages, setMessages] = useState<string[]>([]);
  const [messageData, setMessageData] = useState<InboundMessage[]>([]);
  const [inputValue, setInputValue] = useState('');

  const chatWS = useRef<WebSocket | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const inputFileRef = useRef<HTMLInputElement>(null);

  const jwt = Cookie.get('rsCookie')!;

  const { data: meData } = useQuery({
    queryKey: ['me', roomID],
    queryFn: () => getMe(roomID!, jwt),
    enabled: !!roomID && !!jwt,
  });

  const senderId = meData?.id;
  const username = meData?.username;

  const connectChatWebSocket = useCallback(() => {
    if (!roomID) return;
    if (chatWS.current) return;

    const ws: WebSocket = new WebSocket(`${BASE_WS_URL}/ws/chat/${roomID}`);
    chatWS.current = ws;

    ws.onopen = () => {
      console.log('chat socket has opened!');
    };

    ws.onclose = () => {
      console.warn('Chat WebSocket closed');
    };

    ws.onerror = () => {
      console.error('chat socket has closed!');
    };

    ws.onmessage = (event: MessageEvent) => {
      try {
        const data: InboundMessage = JSON.parse(event.data);
        setMessages((prev) => [...prev, data.payload]);
        setMessageData((prev) => [...prev, data]);
        // console.log('message data:', data);
      } catch (error) {
        console.error(error);
      }
    };
  }, [roomID]);

  useEffect(() => {
    connectChatWebSocket();

    return () => {
      if (chatWS.current?.readyState === WebSocket.OPEN) {
        chatWS.current.close();
      }
      chatWS.current = null;
    };
  }, [connectChatWebSocket]);

  console.log('messageData:', messageData);

  const sendMessage = () => {
    const text = inputValue.trim();
    if (!text) return;

    const ws = chatWS.current;
    if (!ws || ws.readyState !== WebSocket.OPEN) return;

    const isPollCommand = text.match(/^\/poll$/) ? true : false;

    const outBoundMsg: OutboundMessage = {
      senderId: senderId,
      username: username,
      payload: text,
      expiration: 60,
      isCommand: isPollCommand,
    };

    ws.send(JSON.stringify(outBoundMsg));
    setInputValue('');

    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
    }
  };

  const [image, setImage] = useState('');

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { files } = e.target;
    if (files && files.length) {
      const filename = files[0].name;

      var parts = filename.split('.');
      const fileType = parts[parts.length - 1];
      console.log('fileType', fileType);

      setImage(files[0] as any);
      console.log('image', image);
    }
  };

  const handleOnInput = (e: React.FormEvent<HTMLTextAreaElement>) => {
    const target = e.target as HTMLTextAreaElement;
    target.style.height = 'auto';
    const lineHeight = 44;
    const maxHeight = lineHeight * 2.5;
    target.style.height = Math.min(target.scrollHeight, maxHeight) + 'px';
    target.style.overflowY =
      target.scrollHeight > maxHeight ? 'auto' : 'hidden';
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  const messagesEndRef = useRef<null | HTMLDivElement>(null);
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  return (
    <Sidebar title='Conversation' open={open} onClose={onClose}>
      <div className='h-[calc(100%-100px)] flex flex-col'>
        <div className='flex-1 flex flex-col justify-between items-center gap-4 w-full py-8 px-12 bg-white rounded-16 overflow-y-auto'>
          <div className='flex flex-col items-center gap-4 w-full '>
            <div className='flex items-center mt-4 self-start gap-16 w-full'>
              <div
                className='p-4 self-center rounded-8 bg-violet-100 hover:bg-violet-200 duration-150 cursor-pointer'
                onClick={() => setIsChatExpanded(!isChatExpanded)}
              >
                {isChatExpanded ? (
                  <ChevronRight size={20} className='text-violet-600' />
                ) : (
                  <ChevronLeft size={20} className='text-violet-600' />
                )}
              </div>
              <div className='flex items-center'>
                <div className='flex items-center gap-8 mr-8'>
                  <p className='self-center text-xs text-slate-800'>
                    Let everyone send messages
                  </p>
                  <Switch />
                </div>
                <Separator orientation='vertical' className='h-6 bg-gray-200' />
                <div className='p-8 rounded-4 hover:scale-125 duration-300 cursor-pointer'>
                  <SettingsIcon size={16} className='text-violet-600' />
                </div>
              </div>
            </div>
            <span className='self-start text-xs text-gray-600'>
              Expiry time: 60 seconds
            </span>
            <Separator className='mt-4' />
          </div>
          <div className='flex-1 py-4 w-full overflow-y-auto scrollbar-thin scrollbar-thumb-gray-300 scrollbar-track-white'>
            <div className='flex flex-col gap-8'>
              {messageData.map((message, index) => (
                <Message
                  key={index}
                  index={index}
                  messageData={message}
                  isLocal={message.senderId === senderId}
                />
              ))}
            </div>
            {messages.length > 0 && <div ref={messagesEndRef} />}
          </div>
          <div className='flex items-center gap-4 w-full'>
            <input
              type='file'
              ref={inputFileRef}
              className='hidden'
              onChange={handleFileUpload}
            />
            <ImagePlusIcon
              size={20}
              className='text-gray-600 hover:text-green-700 duration-300 cursor-pointer'
              onClick={() => inputFileRef.current?.click()}
            />
            <textarea
              ref={textareaRef}
              rows={1}
              placeholder='Send a message to everyone'
              value={inputValue}
              className='flex-1 py-12 px-4 rounded-12 text-sm font-light indent-16 bg-gray-200 outline-hidden duration-300 ease-in-out hover:bg-gray-100 focus:outline-hidden focus:bg-gray-100 resize-none overflow-hidden scrollbar-thin scrollbar-thumb-gray-300 scrollbar-track-gray-100'
              onChange={(e) => setInputValue(e.target.value)}
              onKeyDown={handleKeyDown}
              onInput={(e) => handleOnInput(e)}
            />
            <button
              className='p-12 h-44 self-center rounded-8 duration-200 hover:bg-green-200'
              onClick={sendMessage}
            >
              <SendHorizonalIcon size={20} className='text-green-600' />
            </button>
          </div>
          <KbdGroup className='flex gap-4 mt-4 text-xs text-gray-600'>
            <Kbd>⏎</Kbd>
            <span className='text-xs'>to send message &</span>
            <Kbd>/poll</Kbd>
            <span className='text-xs'>to create poll</span>
          </KbdGroup>
        </div>
      </div>
    </Sidebar>
  );
};

export default Chat;
