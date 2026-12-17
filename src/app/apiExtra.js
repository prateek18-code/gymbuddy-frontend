import { api } from "@/app/api";

// Endpoints for conversations (inbox, message requests, groups), the posts feed, comments and GIFs.
// They are added to the same `api` instance, so the cookies / refresh logic of app/api.js applies.

const data = (r) => r.data;
const body = (url, method, b) => ({ url, method, body: b });

const withTags = api.enhanceEndpoints({
  addTagTypes: ["Conversations", "Conversation", "InboxSummary", "PostFeed", "PostComments", "SinglePost"],
});

export const apiExtra = withTags.injectEndpoints({
  endpoints: (b) => ({
    // ---------- CONVERSATIONS  /api/conversations ----------
    getConversations: b.query({
      query: ({ folder = "inbox" } = {}) => `/conversations?folder=${folder}`,
      transformResponse: data,
      providesTags: ["Conversations"],
    }),
    getInboxSummary: b.query({
      query: () => "/conversations/summary",
      transformResponse: data,
      providesTags: ["InboxSummary"],
    }),
    getConversation: b.query({
      query: (id) => `/conversations/${id}`,
      transformResponse: data,
      providesTags: (r, e, id) => [{ type: "Conversation", id }],
    }),
    // Chat page for /chat/:connectionId links
    getConversationByConnection: b.query({
      query: (connectionId) => `/conversations/by-connection/${connectionId}`,
      transformResponse: data,
      keepUnusedDataFor: 0,
    }),
    openDirectConversation: b.mutation({
      query: (userId) => body("/conversations/direct", "POST", { userId }),
      transformResponse: data,
    }),
    getConversationMessages: b.query({
      query: ({ conversationId, page = 1, limit = 30 }) =>
        `/conversations/${conversationId}/messages?page=${page}&limit=${limit}`,
      transformResponse: data,
      keepUnusedDataFor: 0,
    }),
    acceptMessageRequest: b.mutation({
      query: (id) => ({ url: `/conversations/${id}/accept`, method: "POST" }),
      invalidatesTags: (r, e, id) => ["Conversations", "InboxSummary", { type: "Conversation", id }],
    }),
    declineMessageRequest: b.mutation({
      query: (id) => ({ url: `/conversations/${id}/decline`, method: "POST" }),
      invalidatesTags: (r, e, id) => ["Conversations", "InboxSummary", { type: "Conversation", id }],
    }),

    // ---------- GROUPS ----------
    createGroup: b.mutation({
      query: (v) => body("/conversations/groups", "POST", v),
      transformResponse: data,
      invalidatesTags: ["Conversations", "InboxSummary"],
    }),
    renameGroup: b.mutation({
      query: ({ id, name }) => body(`/conversations/${id}/group`, "PATCH", { name }),
      invalidatesTags: (r, e, { id }) => ["Conversations", { type: "Conversation", id }],
    }),
    addGroupMembers: b.mutation({
      query: ({ id, memberIds }) => body(`/conversations/${id}/members`, "POST", { memberIds }),
      invalidatesTags: (r, e, { id }) => ["Conversations", { type: "Conversation", id }],
    }),
    removeGroupMember: b.mutation({
      query: ({ id, userId }) => ({ url: `/conversations/${id}/members/${userId}`, method: "DELETE" }),
      invalidatesTags: (r, e, { id }) => ["Conversations", { type: "Conversation", id }],
    }),
    leaveGroup: b.mutation({
      query: (id) => ({ url: `/conversations/${id}/leave`, method: "POST" }),
      invalidatesTags: ["Conversations", "InboxSummary"],
    }),

    // ---------- GIFS (searched through the backend) ----------
    searchGifs: b.query({
      query: ({ q = "", type = "gifs" }) => `/conversations/gifs?type=${type}&q=${encodeURIComponent(q)}`,
      transformResponse: (r) => r.data,
      keepUnusedDataFor: 120,
    }),

    // ---------- POSTS FEED + COMMENTS ----------
    getPostFeed: b.query({
      query: ({ scope = "everyone", page = 1, limit = 10 }) => `/posts/feed?scope=${scope}&page=${page}&limit=${limit}`,
      providesTags: ["PostFeed"],
    }),
    getPost: b.query({
      query: (postId) => `/posts/${postId}`,
      transformResponse: data,
      providesTags: (r, e, postId) => [{ type: "SinglePost", id: postId }],
    }),
    getComments: b.query({
      query: ({ postId, page = 1, limit = 50 }) => `/posts/${postId}/comments?page=${page}&limit=${limit}`,
      providesTags: (r, e, { postId }) => [{ type: "PostComments", id: postId }],
    }),
    addComment: b.mutation({
      query: ({ postId, text }) => body(`/posts/${postId}/comments`, "POST", { text }),
      invalidatesTags: (r, e, { postId }) => [{ type: "PostComments", id: postId }, "PostFeed", { type: "SinglePost", id: postId }, "Posts"],
    }),
    deleteComment: b.mutation({
      query: ({ postId, commentId }) => ({ url: `/posts/${postId}/comments/${commentId}`, method: "DELETE" }),
      invalidatesTags: (r, e, { postId }) => [{ type: "PostComments", id: postId }, "PostFeed", { type: "SinglePost", id: postId }, "Posts"],
    }),
  }),
});

export const {
  useGetConversationsQuery,
  useGetInboxSummaryQuery,
  useGetConversationQuery,
  useGetConversationByConnectionQuery,
  useOpenDirectConversationMutation,
  useLazyGetConversationMessagesQuery,
  useAcceptMessageRequestMutation,
  useDeclineMessageRequestMutation,
  useCreateGroupMutation,
  useRenameGroupMutation,
  useAddGroupMembersMutation,
  useRemoveGroupMemberMutation,
  useLeaveGroupMutation,
  useSearchGifsQuery,
  useGetPostFeedQuery,
  useGetPostQuery,
  useGetCommentsQuery,
  useAddCommentMutation,
  useDeleteCommentMutation,
} = apiExtra;