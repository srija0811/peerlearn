import React, { useState } from 'react';
import {
  ArrowRightLeft,
  CheckCircle2,
  Clock,
  Calendar,
  Send,
  Inbox,
  Check,
  X,
  MessageSquare,
} from 'lucide-react';
import { Student, ExchangeRequest } from '../types';
import { cloudService } from '../services/cloudService';

interface ExchangeRequestsProps {
  currentStudent: Student | null;
  requests: ExchangeRequest[];
  loadError?: string | null;
  onOpenChat: (request: ExchangeRequest) => void;
  onClose: () => void;
  onScheduleSession: (peerId?: string, defaultSkill?: string, requestId?: string) => void;
}

export const ExchangeRequests: React.FC<ExchangeRequestsProps> = ({
  currentStudent,
  requests,
  loadError,
  onOpenChat,
  onClose,
  onScheduleSession,
}) => {
  const [activeTab, setActiveTab] = useState<'INCOMING' | 'SENT' | 'ACCEPTED' | 'HISTORY'>('INCOMING');
  const [actionError, setActionError] = useState<string | null>(null);
  const [busyRequestId, setBusyRequestId] = useState<string | null>(null);

  if (!currentStudent) return null;

  const incoming = requests.filter((r) => r.receiverId === currentStudent.id && r.status === 'PENDING');
  const sent = requests.filter((r) => r.senderId === currentStudent.id && r.status === 'PENDING');
  const accepted = requests.filter(
    (r) => (r.senderId === currentStudent.id || r.receiverId === currentStudent.id) && r.status === 'ACCEPTED'
  );
  const history = requests.filter(
    (r) =>
      (r.senderId === currentStudent.id || r.receiverId === currentStudent.id) &&
      (r.status === 'REJECTED' || r.status === 'CANCELLED')
  );

  const handleAccept = async (req: ExchangeRequest) => {
    try {
      setActionError(null);
      setBusyRequestId(req.id);
      await cloudService.acceptExchangeRequest(req, currentStudent);
      setActiveTab('ACCEPTED');
    } catch (error) {
      setActionError(error instanceof Error ? error.message : 'Could not accept this request.');
    } finally {
      setBusyRequestId(null);
    }
  };

  const handleReject = async (req: ExchangeRequest) => {
    try {
      setActionError(null);
      setBusyRequestId(req.id);
      await cloudService.rejectExchangeRequest(req, currentStudent);
    } catch (error) {
      setActionError(error instanceof Error ? error.message : 'Could not decline this request.');
    } finally {
      setBusyRequestId(null);
    }
  };

  const handleCancel = async (reqId: string) => {
    try {
      setActionError(null);
      setBusyRequestId(reqId);
      await cloudService.cancelExchangeRequest(reqId);
    } catch (error) {
      setActionError(error instanceof Error ? error.message : 'Could not cancel this request.');
    } finally {
      setBusyRequestId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="bg-white p-6 rounded-3xl border border-gray-100 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <ArrowRightLeft className="w-5 h-5 text-[#7546D8]" />
            <h1 className="text-xl font-extrabold text-[#202033]">Peer Exchange Requests</h1>
          </div>
          <p className="text-xs text-[#77758A]">
            Accept incoming proposals to unlock real-time cross-device peer chat, shared study notes, and session scheduling.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs font-bold text-[#5425A8] bg-[#E9DDFC] px-3 py-1.5 rounded-xl font-mono">
            {incoming.length} Incoming Pending
          </span>
          <span className="text-xs font-bold text-[#16A36A] bg-green-50 px-3 py-1.5 rounded-xl font-mono">
            {accepted.length} Connected
          </span>
          <button
            type="button"
            aria-label="Close exchange requests"
            onClick={onClose}
            className="p-2 text-gray-400 hover:text-gray-700 hover:bg-gray-100 rounded-xl transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap items-center gap-2 p-1.5 bg-white rounded-2xl border border-gray-100 shadow-xs">
        <button
          type="button"
          onClick={() => setActiveTab('INCOMING')}
          className={`px-4 py-2 text-xs font-bold rounded-xl transition-all cursor-pointer flex items-center gap-2 ${
            activeTab === 'INCOMING'
              ? 'bg-[#7546D8] text-white shadow-sm'
              : 'text-[#77758A] hover:text-[#202033]'
          }`}
        >
          <Inbox className="w-3.5 h-3.5" />
          <span>Incoming Requests ({incoming.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('SENT')}
          className={`px-4 py-2 text-xs font-bold rounded-xl transition-all cursor-pointer flex items-center gap-2 ${
            activeTab === 'SENT'
              ? 'bg-[#7546D8] text-white shadow-sm'
              : 'text-[#77758A] hover:text-[#202033]'
          }`}
        >
          <Send className="w-3.5 h-3.5" />
          <span>Sent Requests ({sent.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('ACCEPTED')}
          className={`px-4 py-2 text-xs font-bold rounded-xl transition-all cursor-pointer flex items-center gap-2 ${
            activeTab === 'ACCEPTED'
              ? 'bg-[#16A36A] text-white shadow-sm'
              : 'text-[#77758A] hover:text-[#202033]'
          }`}
        >
          <CheckCircle2 className="w-3.5 h-3.5" />
          <span>Accepted Connections ({accepted.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('HISTORY')}
          className={`px-4 py-2 text-xs font-bold rounded-xl transition-all cursor-pointer flex items-center gap-2 ${
            activeTab === 'HISTORY'
              ? 'bg-gray-800 text-white shadow-sm'
              : 'text-[#77758A] hover:text-[#202033]'
          }`}
        >
          <span>History ({history.length})</span>
        </button>
      </div>

      {/* Error Alert */}
      {(loadError || actionError) && (
        <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700">
          {actionError || loadError}
        </p>
      )}

      {/* INCOMING TAB */}
      {activeTab === 'INCOMING' && (
        <div className="space-y-4">
          {incoming.length === 0 ? (
            <div className="bg-white rounded-3xl p-12 text-center border border-gray-100 space-y-2">
              <Inbox className="w-10 h-10 text-gray-300 mx-auto" />
              <p className="text-sm font-bold text-[#202033]">No pending incoming exchange requests</p>
              <p className="text-xs text-[#77758A]">
                When fellow students discover your skills and propose an exchange, their requests appear here in real time.
              </p>
            </div>
          ) : (
            incoming.map((req) => (
              <div
                key={req.id}
                className="bg-white rounded-2xl p-5 border border-[#E9DDFC] shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4"
              >
                <div className="space-y-2">
                  <div className="flex items-center gap-3">
                    <div
                      className="w-10 h-10 rounded-xl flex items-center justify-center font-bold text-white text-sm"
                      style={{ backgroundColor: req.senderAvatarBg || '#7546D8' }}
                    >
                      {req.senderName.charAt(0)}
                    </div>
                    <div>
                      <h3 className="text-sm font-bold text-[#202033]">{req.senderName}</h3>
                      <p className="text-[11px] text-[#77758A]">{req.senderCollege}</p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 text-xs bg-[#FAF9FD] p-3 rounded-xl border border-gray-100">
                    <span className="text-[#16A36A] font-bold">They will teach you: {req.teachingSkill}</span>
                    <span className="text-gray-400">⇄</span>
                    <span className="text-[#7546D8] font-bold">You will teach them: {req.learningSkill}</span>
                    <span className="text-gray-400">·</span>
                    <span className="text-[#77758A]">Mode: {req.preferredMode}</span>
                  </div>

                  {req.message && <p className="text-xs text-[#77758A] italic">"{req.message}"</p>}
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    disabled={busyRequestId === req.id}
                    onClick={() => void handleReject(req)}
                    className="px-4 py-2 border border-gray-200 text-[#77758A] hover:bg-red-50 hover:text-red-600 disabled:opacity-50 rounded-xl text-xs font-bold transition-colors cursor-pointer"
                  >
                    Decline
                  </button>
                  <button
                    type="button"
                    disabled={busyRequestId === req.id}
                    onClick={() => void handleAccept(req)}
                    className="px-5 py-2 bg-[#7546D8] hover:bg-[#5425A8] disabled:opacity-50 text-white rounded-xl text-xs font-bold shadow-sm transition-colors flex items-center gap-1.5 cursor-pointer"
                  >
                    <Check className="w-4 h-4" />
                    <span>{busyRequestId === req.id ? 'Accepting...' : 'Accept Exchange'}</span>
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* SENT TAB */}
      {activeTab === 'SENT' && (
        <div className="space-y-4">
          {sent.length === 0 ? (
            <div className="bg-white rounded-3xl p-12 text-center border border-gray-100 space-y-2">
              <Send className="w-10 h-10 text-gray-300 mx-auto" />
              <p className="text-sm font-bold text-[#202033]">No pending sent requests</p>
              <p className="text-xs text-[#77758A]">Browse Talent Profiles or Smart Matching to propose new exchanges.</p>
            </div>
          ) : (
            sent.map((req) => (
              <div
                key={req.id}
                className="bg-white rounded-2xl p-5 border border-gray-100 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4"
              >
                <div className="space-y-2">
                  <div className="flex items-center gap-3">
                    <div
                      className="w-10 h-10 rounded-xl flex items-center justify-center font-bold text-white text-sm"
                      style={{ backgroundColor: req.receiverAvatarBg || '#5425A8' }}
                    >
                      {req.receiverName.charAt(0)}
                    </div>
                    <div>
                      <h3 className="text-sm font-bold text-[#202033]">{req.receiverName}</h3>
                      <p className="text-[11px] text-[#77758A]">{req.receiverCollege}</p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 text-xs bg-[#FAF9FD] p-3 rounded-xl border border-gray-100">
                    <span className="text-[#16A36A] font-bold">You offer: {req.teachingSkill}</span>
                    <span className="text-gray-400">⇄</span>
                    <span className="text-[#7546D8] font-bold">You want: {req.learningSkill}</span>
                    <span className="text-gray-400">·</span>
                    <span className="text-amber-600 font-semibold flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      <span>Awaiting Peer Response</span>
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    disabled={busyRequestId === req.id}
                    onClick={() => void handleCancel(req.id)}
                    className="px-4 py-2 border border-gray-200 text-red-600 hover:bg-red-50 disabled:opacity-50 rounded-xl text-xs font-bold transition-colors cursor-pointer"
                  >
                    {busyRequestId === req.id ? 'Cancelling...' : 'Cancel Request'}
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* ACCEPTED TAB */}
      {activeTab === 'ACCEPTED' && (
        <div className="space-y-4">
          {accepted.length === 0 ? (
            <div className="bg-white rounded-3xl p-12 text-center border border-gray-100 space-y-2">
              <CheckCircle2 className="w-10 h-10 text-gray-300 mx-auto" />
              <p className="text-sm font-bold text-[#202033]">No accepted connections yet</p>
              <p className="text-xs text-[#77758A]">
                Once a request is accepted, both students can chat live across devices and schedule learning sessions.
              </p>
            </div>
          ) : (
            accepted.map((req) => {
              const otherStudentId = req.senderId === currentStudent.id ? req.receiverId : req.senderId;
              const otherStudentName = req.senderId === currentStudent.id ? req.receiverName : req.senderName;
              const otherStudentCollege = req.senderId === currentStudent.id ? req.receiverCollege : req.senderCollege;

              return (
                <div
                  key={req.id}
                  className="bg-white rounded-2xl p-5 border border-green-200 bg-green-50/10 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4"
                >
                  <div className="space-y-2">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-[#16A36A] flex items-center justify-center font-bold text-white text-sm">
                        {otherStudentName.charAt(0)}
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <h3 className="text-sm font-bold text-[#202033]">{otherStudentName}</h3>
                          <span className="text-[10px] bg-green-100 text-[#16A36A] font-bold px-2 py-0.5 rounded-full">
                            Connected Peer
                          </span>
                        </div>
                        <p className="text-[11px] text-[#77758A]">{otherStudentCollege}</p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 text-xs bg-white p-3 rounded-xl border border-gray-100">
                      <span className="text-[#16A36A] font-bold">
                        Skills: {req.teachingSkill} ⇄ {req.learningSkill}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => onOpenChat(req)}
                      className="px-5 py-2.5 bg-[#16A36A] hover:bg-green-700 text-white rounded-xl text-xs font-bold shadow-sm transition-colors flex items-center gap-1.5 cursor-pointer"
                    >
                      <MessageSquare className="w-3.5 h-3.5" />
                      <span>Open Private Chat</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onScheduleSession(otherStudentId, req.learningSkill, req.id)}
                      className="px-5 py-2.5 bg-[#7546D8] hover:bg-[#5425A8] text-white rounded-xl text-xs font-bold shadow-sm transition-colors flex items-center gap-1.5 cursor-pointer"
                    >
                      <Calendar className="w-3.5 h-3.5" />
                      <span>Schedule Session</span>
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* HISTORY TAB */}
      {activeTab === 'HISTORY' && (
        <div className="space-y-4">
          {history.length === 0 ? (
            <div className="bg-white rounded-3xl p-12 text-center border border-gray-100">
              <p className="text-sm font-bold text-[#202033]">No past rejected or cancelled requests</p>
            </div>
          ) : (
            history.map((req) => (
              <div
                key={req.id}
                className="bg-white rounded-2xl p-4 border border-gray-100 text-xs text-[#77758A] flex items-center justify-between"
              >
                <div>
                  <span className="font-bold text-[#202033]">
                    {req.senderName} ⇄ {req.receiverName}
                  </span>
                  <span className="ml-2">
                    ({req.teachingSkill} for {req.learningSkill})
                  </span>
                </div>
                <span className="font-semibold text-red-600 bg-red-50 px-2.5 py-0.5 rounded-full uppercase text-[10px]">
                  {req.status}
                </span>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
};
