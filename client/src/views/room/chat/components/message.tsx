import { useState, useEffect } from 'react';
import { format } from 'date-fns';
import { useCountdown } from 'usehooks-ts';
import { CircleCheckBigIcon } from 'lucide-react';
import Expires from './expires';
import React from './react';
import type { InboundMessage } from '../chat';

interface Props {
  index: number;
  messageData: InboundMessage;
  isLocal: boolean;
}

const Message = ({ index, messageData, isLocal }: Props) => {
  const [hoveredMessageIndex, setHoveredMessageIndex] = useState<number | null>(
    null
  );

  const [intervalValue, _setIntervalValue] = useState<number>(1000);
  const [count, { startCountdown, stopCountdown }] = useCountdown({
    countStart: 60,
    intervalMs: intervalValue,
  });

  useEffect(() => {
    startCountdown();
    return () => {
      stopCountdown();
    };
  }, [startCountdown, stopCountdown]);

  return (
    <div className='flex flex-col gap-4'>
      <div className='flex items-center gap-4'>
        <span className='text-xs text-gray-600 font-bold'>
          {isLocal ? 'You' : messageData.username}
        </span>
        <span className='text-xs text-gray-500'>
          {format(new Date(), 'HH:mm')}
        </span>
        <CircleCheckBigIcon size={14} className='text-green-700' />
      </div>
      {count > 0 ? (
        <div
          key={index}
          className='flex items-center gap-4'
          onMouseEnter={() => setHoveredMessageIndex(index)}
          onMouseLeave={() => setHoveredMessageIndex(null)}
        >
          <div className='p-8 w-[74%] h-auto bg-green-100 rounded-lg text-sm break-all'>
            {messageData.payload}
          </div>
          {hoveredMessageIndex === index && <React />}
          <Expires count={count} />
        </div>
      ) : (
        <div className='p-8 w-[74%] h-auto bg-gray-100 rounded-lg text-sm break-all italic text-gray-500'>
          This message has expired.
        </div>
      )}
    </div>
  );
};

export default Message;
