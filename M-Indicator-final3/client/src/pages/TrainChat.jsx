import { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { FaComments, FaPaperPlane, FaUsers, FaTrain, FaCircle, FaComment } from 'react-icons/fa6';
import { HiOutlineHashtag } from 'react-icons/hi2';

/* ─── Simulated Chat Data ─── */
const channels = [
  { id: 'western', name: 'Western Line', iconColor: 'text-green-500', members: 2340, active: true },
  { id: 'central', name: 'Central Line', iconColor: 'text-red-500', members: 1980, active: true },
  { id: 'harbour', name: 'Harbour Line', iconColor: 'text-blue-500', members: 1120, active: true },
  { id: 'trans-harbour', name: 'Trans-Harbour', iconColor: 'text-yellow-500', members: 450, active: false },
  { id: 'general', name: 'General Chat', iconColor: 'text-cyan-400', members: 5200, active: true, isChat: true },
];

const userNames = [
  'MumbaiCommuter', 'DadarLocal', 'VirarFast', 'AndheriTraveler', 'ChurchgateDaily',
  'BorivaliExpress', 'ThaneRider', 'CST_Regular', 'PanvelCommuter', 'KurlaJunction',
  'LowerParel_Guy', 'BandraGirl', 'GhatkoparMetro', 'MaladLocal', 'GoregaonFast',
];

const avatarColors = [
  'from-red-500 to-rose-600', 'from-blue-500 to-cyan-500', 'from-green-500 to-emerald-600',
  'from-purple-500 to-violet-600', 'from-amber-400 to-yellow-500', 'from-pink-500 to-fuchsia-600',
  'from-teal-500 to-emerald-500', 'from-indigo-500 to-blue-600',
];

function generateMessages(channelId) {
  const westernMsgs = [
    { user: 'VirarFast', text: 'Virar fast is running 5 mins late today', time: '08:12' },
    { user: 'ChurchgateDaily', text: 'Platform 3 at Churchgate is very crowded', time: '08:15' },
    { user: 'AndheriTraveler', text: 'Andheri bridge still under repair, use FOB', time: '08:18' },
    { user: 'BorivaliExpress', text: 'Got a seat in 9:05 Borivali fast!', time: '08:22' },
    { user: 'MaladLocal', text: 'Heavy crowd at Malad, skip if possible', time: '08:28' },
    { user: 'GoregaonFast', text: 'Signal issue between Goregaon and Ram Mandir', time: '08:35' },
    { user: 'BandraGirl', text: 'Bandra platform 5 - train just departed', time: '08:40' },
    { user: 'MumbaiCommuter', text: 'Anyone know if the AC local is running today?', time: '08:45' },
  ];
  const centralMsgs = [
    { user: 'DadarLocal', text: 'Dadar fast platform very packed as usual', time: '08:10' },
    { user: 'CST_Regular', text: 'CST to Thane fast leaving in 2 mins from PF4', time: '08:14' },
    { user: 'ThaneRider', text: 'Thane station: train delayed by 8 mins due to signal failure', time: '08:20' },
    { user: 'KurlaJunction', text: 'Avoid Kurla, there is waterlogging near the entrance', time: '08:25' },
    { user: 'MumbaiCommuter', text: 'Kalyan slow running okay, no major delays', time: '08:30' },
    { user: 'GhatkoparMetro', text: 'Ghatkopar interchange smooth today', time: '08:35' },
    { user: 'LowerParel_Guy', text: 'Parel station renovation looking great', time: '08:42' },
  ];
  const harbourMsgs = [
    { user: 'PanvelCommuter', text: 'Panvel fast is running on time! Rare day', time: '08:11' },
    { user: 'MumbaiCommuter', text: 'Vashi to CST slow service is normal', time: '08:18' },
    { user: 'KurlaJunction', text: 'Harbour line crowd is low today, holiday effect', time: '08:24' },
    { user: 'AndheriTraveler', text: 'Andheri to Panvel direct running smoothly', time: '08:30' },
    { user: 'CST_Regular', text: 'Wadala Road station clean up happening, slight delay', time: '08:36' },
  ];
  const generalMsgs = [
    { user: 'MumbaiCommuter', text: 'Good morning everyone! How\'s the commute today?', time: '08:00' },
    { user: 'DadarLocal', text: 'Mumbai weather looking cloudy, keep umbrellas ready', time: '08:05' },
    { user: 'VirarFast', text: 'Anyone tried the new food stall at Borivali station?', time: '08:12' },
    { user: 'BandraGirl', text: 'Metro Line 3 construction update - 80% complete!', time: '08:20' },
    { user: 'ThaneRider', text: 'Monthly pass renewal is now available online', time: '08:28' },
    { user: 'AndheriTraveler', text: 'Pro tip: Board from general coach door 3 at Andheri for less crowd', time: '08:35' },
  ];

  const msgMap = { western: westernMsgs, central: centralMsgs, harbour: harbourMsgs, general: generalMsgs };
  return msgMap[channelId] || generalMsgs;
}

function getUserColor(name) {
  const idx = name.split('').reduce((a, c) => a + c.charCodeAt(0), 0) % avatarColors.length;
  return avatarColors[idx];
}

const pageFade = {
  hidden: { opacity: 0, y: 24 },
  show: { opacity: 1, y: 0, transition: { duration: 0.6, ease: [0.22, 1, 0.36, 1] } },
};

function TrainChat() {
  const [activeChannel, setActiveChannel] = useState('western');
  const [messages, setMessages] = useState(() => generateMessages('western'));
  const [inputText, setInputText] = useState('');
  const [showChannels, setShowChannels] = useState(false);
  const chatEndRef = useRef(null);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const switchChannel = (id) => {
    setActiveChannel(id);
    setMessages(generateMessages(id));
    setShowChannels(false);
  };

  const sendMessage = () => {
    if (!inputText.trim()) return;
    const newMsg = {
      user: 'You',
      text: inputText.trim(),
      time: new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: false }),
      isOwn: true,
    };
    setMessages(prev => [...prev, newMsg]);
    setInputText('');

    // Simulate reply after 2s
    setTimeout(() => {
      const responders = userNames.filter(n => n !== 'You');
      const responder = responders[Math.floor(Math.random() * responders.length)];
      const replies = [
        'Thanks for the update!', 'Good to know!', 'Anyone else seeing this?',
        'Same here, can confirm', 'Which platform?', 'Thanks, very helpful!',
        'Stay safe everyone!', 'How long is the delay?', 'Is there an alternate route?',
      ];
      setMessages(prev => [...prev, {
        user: responder,
        text: replies[Math.floor(Math.random() * replies.length)],
        time: new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: false }),
      }]);
    }, 1500 + Math.random() * 2000);
  };

  const channel = channels.find(c => c.id === activeChannel);

  return (
    <motion.section className="pb-4" variants={pageFade} initial="hidden" animate="show">
      {/* Header */}
      <div className="flex items-center gap-4 mb-4">
        <div className="flex items-center justify-center w-12 h-12 rounded-2xl bg-gradient-to-br from-cyan-500 to-sky-600 shadow-lg">
          <FaComments className="text-xl text-white" />
        </div>
        <div className="flex-1">
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Train Chat</h1>
          <p className="text-gray-500 dark:text-gray-400 text-xs">Live commuter community</p>
        </div>
        <button
          onClick={() => setShowChannels(!showChannels)}
          className="p-2 rounded-xl glass-light dark:glass text-gray-600 dark:text-gray-300 hover:shadow-md transition-all sm:hidden"
        >
          <HiOutlineHashtag className="text-lg" />
        </button>
      </div>

      <div className="flex gap-4" style={{ height: 'calc(100vh - 200px)', minHeight: '500px' }}>
        {/* Channels Sidebar */}
        <motion.div
          className={`${showChannels ? 'fixed inset-0 z-50 bg-gray-900/50 sm:relative sm:bg-transparent' : 'hidden sm:block'} sm:w-56 shrink-0`}
          onClick={(e) => { if (e.target === e.currentTarget) setShowChannels(false); }}
        >
          <div className="glass-light dark:glass rounded-2xl p-3 shadow-card-light dark:shadow-card-dark h-full overflow-y-auto w-64 sm:w-full ml-auto sm:ml-0">
            <p className="text-xs text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-2 px-2">Channels</p>
            {channels.map(ch => (
              <button
                key={ch.id}
                onClick={() => switchChannel(ch.id)}
                className={`w-full flex items-center gap-2 px-3 py-2.5 rounded-xl text-left transition-all mb-1 ${
                  activeChannel === ch.id
                    ? 'bg-gradient-to-r from-cyan-500/10 to-sky-500/10 border border-cyan-500/20'
                    : 'hover:bg-white/5'
                }`}
              >
                <span className="text-lg">{ch.isChat ? <FaComment className={ch.iconColor} /> : <FaCircle className={ch.iconColor} />}</span>
                <div className="flex-1 min-w-0">
                  <p className={`text-sm font-medium truncate ${activeChannel === ch.id ? 'text-cyan-500' : 'text-gray-700 dark:text-gray-300'}`}>
                    {ch.name}
                  </p>
                  <p className="text-xs text-gray-500 dark:text-gray-400">{ch.members.toLocaleString()} members</p>
                </div>
                {ch.active && <FaCircle className="text-[6px] text-emerald-500" />}
              </button>
            ))}

            <div className="mt-4 p-3 rounded-xl bg-cyan-500/5 border border-cyan-500/10">
              <div className="flex items-center gap-2 mb-1">
                <FaUsers className="text-cyan-500 text-xs" />
                <span className="text-xs text-gray-500 dark:text-gray-400">Online Now</span>
              </div>
              <p className="text-lg font-bold text-gray-900 dark:text-white">{Math.floor(Math.random() * 200) + 300}</p>
            </div>
          </div>
        </motion.div>

        {/* Chat Area */}
        <div className="flex-1 flex flex-col glass-light dark:glass rounded-2xl shadow-card-light dark:shadow-card-dark overflow-hidden">
          {/* Channel Header */}
          <div className="flex items-center gap-3 px-4 py-3 border-b border-white/10">
            <span className="text-lg">{channel?.isChat ? <FaComment className={channel?.iconColor} /> : <FaCircle className={channel?.iconColor} />}</span>
            <div>
              <p className="font-semibold text-gray-900 dark:text-white text-sm">{channel?.name}</p>
              <p className="text-xs text-gray-500 dark:text-gray-400">{channel?.members.toLocaleString()} members · Live updates</p>
            </div>
            <FaTrain className="ml-auto text-gray-400" />
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto px-4 py-3 space-y-3">
            <AnimatePresence>
              {messages.map((msg, i) => (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className={`flex items-start gap-2 ${msg.isOwn ? 'flex-row-reverse' : ''}`}
                >
                  {/* Avatar */}
                  <div className={`w-8 h-8 rounded-full bg-gradient-to-br ${msg.isOwn ? 'from-cyan-500 to-sky-600' : getUserColor(msg.user)} flex items-center justify-center shrink-0 shadow-sm`}>
                    <span className="text-white text-xs font-bold">{msg.user[0]}</span>
                  </div>
                  
                  <div className={`max-w-[75%] ${msg.isOwn ? 'text-right' : ''}`}>
                    <div className="flex items-center gap-2 mb-0.5">
                      {!msg.isOwn && <span className="text-xs font-medium text-gray-700 dark:text-gray-300">{msg.user}</span>}
                      <span className="text-[10px] text-gray-400">{msg.time}</span>
                    </div>
                    <div className={`px-3 py-2 rounded-2xl text-sm ${
                      msg.isOwn
                        ? 'bg-gradient-to-r from-cyan-500 to-sky-600 text-white rounded-tr-sm'
                        : 'bg-gray-100/80 dark:bg-white/5 text-gray-800 dark:text-gray-200 rounded-tl-sm'
                    }`}>
                      {msg.text}
                    </div>
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
            <div ref={chatEndRef} />
          </div>

          {/* Input */}
          <div className="px-4 py-3 border-t border-white/10">
            <form
              onSubmit={(e) => { e.preventDefault(); sendMessage(); }}
              className="flex items-center gap-2"
            >
              <input
                type="text"
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                placeholder={`Message #${channel?.name || 'channel'}...`}
                className="flex-1 px-4 py-2.5 rounded-xl bg-gray-100/50 dark:bg-white/5 border border-white/10 text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-cyan-500/40 text-sm"
              />
              <motion.button
                type="submit"
                whileTap={{ scale: 0.9 }}
                className="w-10 h-10 rounded-xl bg-gradient-to-r from-cyan-500 to-sky-600 flex items-center justify-center shadow-md hover:shadow-lg transition-all"
              >
                <FaPaperPlane className="text-white text-sm" />
              </motion.button>
            </form>
          </div>
        </div>
      </div>
    </motion.section>
  );
}

export default TrainChat;
