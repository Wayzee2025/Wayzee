const { useState, useRef, useEffect } = React;
function VoiceJournal({ user }) {
  const [isRecording, setIsRecording] = useState(false);
  const [recordingTime, setRecordingTime] = useState(0);
  const [loading, setLoading] = useState(false);
  const [recentEntries, setRecentEntries] = useState([]);
  const [textEntry, setTextEntry] = useState('');
  const [activeTab, setActiveTab] = useState('voice');
  
  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);
  const timerRef = useRef(null);

  useEffect(() => {
    loadRecentEntries();
  }, []);

  const loadRecentEntries = async () => {
    try {
      const response = await window.apiRequest('GET', '/journaling?limit=5');
      setRecentEntries(response.entries);
    } catch (error) {
      console.error('Failed to load journal entries:', error);
    }
  };

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream);
      
      mediaRecorderRef.current = mediaRecorder;
      audioChunksRef.current = [];
      
      mediaRecorder.ondataavailable = (event) => {
        audioChunksRef.current.push(event.data);
      };
      
      mediaRecorder.onstop = async () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
        await submitVoiceEntry(audioBlob);
        stream.getTracks().forEach(track => track.stop());
      };
      
      mediaRecorder.start();
      setIsRecording(true);
      setRecordingTime(0);
      
      // Start timer
      timerRef.current = setInterval(() => {
        setRecordingTime(prev => {
          if (prev >= 60) {
            stopRecording();
            return 60;
          }
          return prev + 1;
        });
      }, 1000);
      
    } catch (error) {
      console.error('Failed to start recording:', error);
      alert('Could not access microphone. Please check permissions.');
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
      clearInterval(timerRef.current);
    }
  };

  const submitVoiceEntry = async (audioBlob) => {
    setLoading(true);
    try {
      const formData = new FormData();
      formData.append('audio', audioBlob, 'voice-journal.webm');
      
      const endpoint = activeTab === 'action' ? '/journaling/voice-action' : '/journaling/voice';
      
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('wayzee_token')}`
        },
        body: formData
      });
      
      if (activeTab === 'action') {
        const result = await response.json();
        if (result.suggestedNextAction) {
          alert(`Action saved! Suggestion: ${result.suggestedNextAction}`);
        }
      }
      
      await loadRecentEntries();
    } catch (error) {
      console.error('Failed to submit voice entry:', error);
      alert(`Failed to save ${activeTab === 'action' ? 'action' : 'journal entry'}`);
    } finally {
      setLoading(false);
    }
  };

  const submitTextEntry = async () => {
    if (!textEntry.trim()) return;
    
    setLoading(true);
    try {
      await window.apiRequest('POST', '/journaling/text', {
        text: textEntry
      });
      
      setTextEntry('');
      await loadRecentEntries();
    } catch (error) {
      console.error('Failed to submit text entry:', error);
      alert('Failed to save journal entry');
    } finally {
      setLoading(false);
    }
  };

  const toggleTranscriptVisibility = async (entryId, visible) => {
    try {
      const response = await window.apiRequest('PATCH', `/journaling/${entryId}/transcript-visibility`, {
        visible
      });
      
      // Update the entry in the current state
      setRecentEntries(prev => prev.map(entry => 
        entry.id === entryId 
          ? { ...entry, transcript: visible ? response.entry.transcript : undefined, transcriptVisible: visible }
          : entry
      ));
    } catch (error) {
      console.error('Failed to toggle transcript visibility:', error);
    }
  };

  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <div className="glass-card rounded-lg p-6">
      <h3 className="text-lg font-semibold text-gray-800 mb-4">Journal</h3>
      
      {/* Tabs */}
      <div className="flex mb-4 border-b">
        <button
          onClick={() => setActiveTab('voice')}
          className={`px-4 py-2 font-medium ${
            activeTab === 'voice' 
              ? 'border-b-2 border-green-500 text-green-600' 
              : 'text-gray-600'
          }`}
        >
          Voice
        </button>
        <button
          onClick={() => setActiveTab('text')}
          className={`px-4 py-2 font-medium ${
            activeTab === 'text' 
              ? 'border-b-2 border-green-500 text-green-600' 
              : 'text-gray-600'
          }`}
        >
          Text
        </button>
        <button
          onClick={() => setActiveTab('action')}
          className={`px-4 py-2 font-medium ${
            activeTab === 'action' 
              ? 'border-b-2 border-green-500 text-green-600' 
              : 'text-gray-600'
          }`}
        >
          Action
        </button>
      </div>

      {/* Voice Tab */}
      {activeTab === 'voice' && (
        <div className="text-center space-y-4">
          <div className="relative">
            <button
              onClick={isRecording ? stopRecording : startRecording}
              disabled={loading}
              className={`w-20 h-20 rounded-full text-white font-bold text-xl transition-all disabled:opacity-50 ${
                isRecording 
                  ? 'bg-red-500 hover:bg-red-600 voice-recording' 
                  : 'bg-green-600 hover:bg-green-700'
              }`}
            >
              {isRecording ? (
                <i className="fas fa-stop"></i>
              ) : (
                <i className="fas fa-microphone"></i>
              )}
            </button>
            
            {isRecording && (
              <div className="absolute -bottom-8 left-1/2 transform -translate-x-1/2">
                <div className="text-red-600 font-mono text-sm">
                  {formatTime(recordingTime)} / 1:00
                </div>
              </div>
            )}
          </div>
          
          <p className="text-gray-600 text-sm">
            {isRecording ? 'Recording...' : 'Tap to start recording (max 60 seconds)'}
          </p>
          
          {loading && (
            <div className="text-green-600">
              <i className="fas fa-spinner fa-spin mr-2"></i>
              Processing your journal entry...
            </div>
          )}
        </div>
      )}

      {/* Text Tab */}
      {activeTab === 'text' && (
        <div className="space-y-4">
          <textarea
            value={textEntry}
            onChange={(e) => setTextEntry(e.target.value)}
            placeholder="What's on your mind?"
            className="w-full h-32 p-3 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500 resize-none"
            maxLength="1000"
          />
          
          <div className="flex justify-between items-center">
            <span className="text-sm text-gray-500">
              {textEntry.length}/1000 characters
            </span>
            
            <button
              onClick={submitTextEntry}
              disabled={!textEntry.trim() || loading}
              className="bg-green-600 text-white px-4 py-2 rounded-md hover:bg-green-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? 'Saving...' : 'Save Entry'}
            </button>
          </div>
        </div>
      )}

      {/* Action Tab */}
      {activeTab === 'action' && (
        <div className="space-y-4">
          <div className="text-center space-y-4">
            <p className="text-gray-600 text-sm mb-4">Record what action you took today</p>
            
            <div className="relative">
              <button
                onClick={isRecording ? stopRecording : startRecording}
                disabled={loading}
                className={`w-20 h-20 rounded-full text-white font-bold text-xl transition-all disabled:opacity-50 ${
                  isRecording 
                    ? 'bg-red-500 hover:bg-red-600 voice-recording' 
                    : 'bg-green-600 hover:bg-green-700'
                }`}
              >
                {isRecording ? (
                  <i className="fas fa-stop"></i>
                ) : (
                  <i className="fas fa-microphone"></i>
                )}
              </button>
              
              {isRecording && (
                <div className="absolute -bottom-8 left-1/2 transform -translate-x-1/2">
                  <div className="text-red-600 font-mono text-sm">
                    {formatTime(recordingTime)} / 1:00
                  </div>
                </div>
              )}
            </div>
            
            <p className="text-gray-600 text-sm">
              {isRecording ? 'Recording your action...' : 'Tap to record your daily action'}
            </p>
            
            {loading && (
              <div className="text-green-600">
                <i className="fas fa-spinner fa-spin mr-2"></i>
                Processing your action...
              </div>
            )}
          </div>
        </div>
      )}

      {/* Recent Entries */}
      {recentEntries.length > 0 && (
        <div className="mt-6 pt-6 border-t">
          <h4 className="font-medium text-gray-800 mb-3">Recent Entries</h4>
          
          <div className="space-y-3">
            {recentEntries.map((entry) => (
              <div key={entry.id} className="bg-gray-50 rounded-lg p-3">
                <div className="flex justify-between items-start mb-2">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-medium capitalize">
                      {entry.type === 'mood' ? `${entry.emoji} ${entry.mood}` : entry.type}
                    </span>
                    {entry.detectedMood && (
                      <span className="text-xs bg-blue-100 text-blue-800 px-2 py-1 rounded">
                        {entry.detectedMood.primaryMood}
                      </span>
                    )}
                  </div>
                  <span className="text-xs text-gray-500">
                    {new Date(entry.createdAt).toLocaleDateString()}
                  </span>
                </div>
                
                {entry.type === 'text' && (
                  <p className="text-sm text-gray-700 line-clamp-3">{entry.text}</p>
                )}
                
                {entry.type === 'voice' && (
                  <div>
                    {entry.transcript ? (
                      <div>
                        <p className="text-sm text-gray-700 line-clamp-2">{entry.transcript}</p>
                        <button
                          onClick={() => toggleTranscriptVisibility(entry.id, false)}
                          className="text-xs text-blue-600 hover:underline mt-1"
                        >
                          Hide transcript
                        </button>
                      </div>
                    ) : (
                      <div>
                        <p className="text-sm text-gray-500 italic">Voice entry</p>
                        <button
                          onClick={() => toggleTranscriptVisibility(entry.id, true)}
                          className="text-xs text-blue-600 hover:underline mt-1"
                        >
                          Show transcript
                        </button>
                      </div>
                    )}
                  </div>
                )}
                
                {entry.type === 'action' && (
                  <div className="flex items-center space-x-2">
                    <div className="text-green-500">
                      <i className="fas fa-check-circle"></i>
                    </div>
                    <p className="text-sm text-gray-700">{entry.action}</p>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

window.VoiceJournal = VoiceJournal;