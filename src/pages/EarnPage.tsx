import { useState, useEffect } from 'react';
import { Twitter, Send, Play, CheckCircle2, ExternalLink } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { API_URL } from '../lib/supabase';

interface Task {
  id: string;
  task_type: string;
  title: string;
  description: string;
  reward_points: number;
  verification_url: string;
  is_active: boolean;
}

interface TaskCompletion {
  task_id: string;
  verification_status: string;
}

export const EarnPage = () => {
  const { user, refreshUser } = useApp();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [completions, setCompletions] = useState<TaskCompletion[]>([]);
  const [loading, setLoading] = useState<string | null>(null);
  const [message, setMessage] = useState('');

  const loadTasks = async () => {
    try {
      const response = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/rest/v1/tasks?is_active=eq.true`,
        {
          headers: {
            apikey: import.meta.env.VITE_SUPABASE_ANON_KEY,
            Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`,
          },
        }
      );

      const data = await response.json();
      if (Array.isArray(data)) {
        setTasks(data);
      }
    } catch (error) {
      console.error('Error loading tasks:', error);
    }
  };

  const loadCompletions = async () => {
    if (!user) return;

    try {
      const response = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/rest/v1/user_task_completions?user_id=eq.${user.id}`,
        {
          headers: {
            apikey: import.meta.env.VITE_SUPABASE_ANON_KEY,
            Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`,
          },
        }
      );

      const data = await response.json();
      if (Array.isArray(data)) {
        setCompletions(data);
      }
    } catch (error) {
      console.error('Error loading completions:', error);
    }
  };

  const handleTaskClick = async (task: Task) => {
    if (!user || loading) return;

    const completed = completions.find((c) => c.task_id === task.id);
    if (completed) return;

    if (task.verification_url) {
      window.open(task.verification_url, '_blank');
    }

    setLoading(task.id);
    setMessage('');

    setTimeout(async () => {
      try {
        const response = await fetch(`${API_URL}/verify-task`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            userId: user.id,
            taskId: task.id,
          }),
        });

        const data = await response.json();

        if (data.success) {
          setMessage(`Task completed! You earned ${data.rewardPoints} points!`);
          await refreshUser();
          loadCompletions();
        } else {
          setMessage(data.error || 'Task verification failed');
        }
      } catch (error) {
        setMessage('Failed to verify task. Please try again.');
      } finally {
        setLoading(null);
      }
    }, task.task_type.startsWith('watch_ad') ? 3000 : 2000);
  };

  useEffect(() => {
    loadTasks();
  }, []);

  useEffect(() => {
    loadCompletions();
  }, [user]);

  const getTaskIcon = (taskType: string) => {
    if (taskType.includes('twitter')) return <Twitter className="text-blue-400" size={24} />;
    if (taskType.includes('telegram')) return <Send className="text-blue-500" size={24} />;
    if (taskType.includes('ad')) return <Play className="text-green-500" size={24} />;
    return <CheckCircle2 className="text-purple-500" size={24} />;
  };

  const followTasks = tasks.filter((t) => t.task_type.includes('follow'));
  const adTasks = tasks.filter((t) => t.task_type.includes('ad'));

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-900 via-purple-900 to-pink-900 pb-24 p-6">
      <div className="pt-4">
        <h1 className="text-4xl font-bold text-white mb-2">Earn Points</h1>
        <p className="text-purple-200 mb-6">Complete tasks and earn rewards</p>

        {message && (
          <div
            className={`mb-4 p-4 rounded-xl text-center font-semibold ${
              message.includes('completed')
                ? 'bg-green-500/20 text-green-200'
                : 'bg-red-500/20 text-red-200'
            }`}
          >
            {message}
          </div>
        )}

        <div className="mb-8">
          <h2 className="text-2xl font-bold text-white mb-4 flex items-center gap-2">
            <Send className="text-blue-400" />
            Follow & Join
          </h2>
          <div className="space-y-3">
            {followTasks.map((task) => {
              const completed = completions.find((c) => c.task_id === task.id);
              const isLoading = loading === task.id;

              return (
                <div
                  key={task.id}
                  className={`bg-white/10 backdrop-blur-md rounded-2xl p-4 transition-all duration-300 ${
                    completed ? 'opacity-60' : 'hover:scale-102 hover:bg-white/20'
                  }`}
                >
                  <div className="flex items-center gap-4">
                    <div className="flex-shrink-0">{getTaskIcon(task.task_type)}</div>
                    <div className="flex-1">
                      <h3 className="text-white font-bold text-lg">{task.title}</h3>
                      <p className="text-purple-200 text-sm">{task.description}</p>
                      <div className="flex items-center gap-2 mt-2">
                        <div className="bg-yellow-500/20 px-3 py-1 rounded-full">
                          <span className="text-yellow-300 font-bold">
                            +{task.reward_points} pts
                          </span>
                        </div>
                      </div>
                    </div>
                    <button
                      onClick={() => handleTaskClick(task)}
                      disabled={!!completed || isLoading}
                      className={`flex-shrink-0 px-6 py-3 rounded-xl font-bold transition-all duration-300 ${
                        completed
                          ? 'bg-green-500 text-white'
                          : isLoading
                          ? 'bg-gray-600 text-gray-300'
                          : 'bg-gradient-to-r from-blue-500 to-purple-500 text-white hover:scale-105'
                      }`}
                    >
                      {completed ? (
                        <CheckCircle2 size={20} />
                      ) : isLoading ? (
                        'Verifying...'
                      ) : (
                        <ExternalLink size={20} />
                      )}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div>
          <h2 className="text-2xl font-bold text-white mb-4 flex items-center gap-2">
            <Play className="text-green-400" />
            Watch & Earn
          </h2>
          <div className="space-y-3">
            {adTasks.map((task) => {
              const completed = completions.find((c) => c.task_id === task.id);
              const isLoading = loading === task.id;

              return (
                <div
                  key={task.id}
                  className={`bg-white/10 backdrop-blur-md rounded-2xl p-4 transition-all duration-300 ${
                    completed ? 'opacity-60' : 'hover:scale-102 hover:bg-white/20'
                  }`}
                >
                  <div className="flex items-center gap-4">
                    <div className="flex-shrink-0">{getTaskIcon(task.task_type)}</div>
                    <div className="flex-1">
                      <h3 className="text-white font-bold text-lg">{task.title}</h3>
                      <p className="text-purple-200 text-sm">{task.description}</p>
                      <div className="flex items-center gap-2 mt-2">
                        <div className="bg-yellow-500/20 px-3 py-1 rounded-full">
                          <span className="text-yellow-300 font-bold">
                            +{task.reward_points} pts
                          </span>
                        </div>
                      </div>
                    </div>
                    <button
                      onClick={() => handleTaskClick(task)}
                      disabled={!!completed || isLoading}
                      className={`flex-shrink-0 px-6 py-3 rounded-xl font-bold transition-all duration-300 ${
                        completed
                          ? 'bg-green-500 text-white'
                          : isLoading
                          ? 'bg-yellow-600 text-white animate-pulse'
                          : 'bg-gradient-to-r from-green-500 to-teal-500 text-white hover:scale-105'
                      }`}
                    >
                      {completed ? (
                        <CheckCircle2 size={20} />
                      ) : isLoading ? (
                        'Watching...'
                      ) : (
                        <Play size={20} />
                      )}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="mt-8 bg-gradient-to-r from-yellow-500/20 to-orange-500/20 backdrop-blur-md rounded-2xl p-6 border border-yellow-500/30">
          <h3 className="text-white font-bold text-lg mb-2">Earn More with Referrals!</h3>
          <p className="text-yellow-200 text-sm">
            Invite friends and earn 10% of their task rewards automatically!
          </p>
        </div>
      </div>
    </div>
  );
};
