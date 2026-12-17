import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";

export const API_URL =
  import.meta.env.VITE_API_URL ?? "http://localhost:3000/api";

// Auth lives in httpOnly cookies (accessToken + refreshToken) – so we only need credentials:"include".
const rawBaseQuery = fetchBaseQuery({
  baseUrl: API_URL,
  credentials: "include",
});

// One refresh at a time, even if 5 requests fail together.
let inflight = null;
export const refreshSession = () => {
  if (!inflight) {
    inflight = fetch(`${API_URL}/auth/refresh-token`, {
      method: "POST",
      credentials: "include",
    })
      .then((r) => r.ok)
      .catch(() => false)
      .finally(() => {
        inflight = null;
      });
  }
  return inflight;
};

const baseQueryWithReauth = async (args, api, extra) => {
  let result = await rawBaseQuery(args, api, extra);
  const url = typeof args === "string" ? args : args.url;
  // 401 on /auth/* (wrong password etc.) is a real answer, not an expired session
  if (result.error?.status === 401 && !url.startsWith("/auth/")) {
    if (await refreshSession()) {
      result = await rawBaseQuery(args, api, extra);
    } else {
      api.dispatch({ type: "auth/sessionExpired" });
    }
  }
  return result;
};

const data = (r) => r.data;

// Patches the cached post list so a like shows up immediately, then settles on the server's numbers.
const optimisticLike = async ({
  dispatch,
  queryFulfilled,
  postId,
  userId,
  limit,
  liked,
}) => {
  const patch = (change) =>
    dispatch(
      api.util.updateQueryData("getUserPosts", { userId, limit }, (draft) => {
        const post = draft.data.find((p) => p._id === postId);
        if (post) change(post);
      }),
    );

  const optimistic = patch((p) => {
    p.likedByMe = liked;
    p.likeCount = Math.max(0, p.likeCount + (liked ? 1 : -1));
  });

  try {
    const { data: res } = await queryFulfilled;
    patch((p) => {
      p.likedByMe = res.data.liked;
      p.likeCount = res.data.likeCount;
    });
  } catch {
    optimistic.undo();
  }
};
const body = (url, method, b) => ({ url, method, body: b });
    discover: b.query({
      query: ({ page = 1, limit = 20, includePassed = false, scope = "match" }) =>
        `/buddies/discover?page=${page}&limit=${limit}${includePassed ? "&includePassed=true" : ""}${scope === "everyone" ? "&scope=everyone" : ""}`,
      keepUnusedDataFor: 0,
})

export const api = createApi({
  reducerPath: "api",
  baseQuery: baseQueryWithReauth,
  tagTypes: [
    "Profile",
    "Preference",
    "Requests",
    "Connections",
    "Notifications",
    "UnreadCount",
    "Blocks",
    "Reports",
    "PublicProfile",
    "Posts",
    "PostLikes",
    "Instants",
    "City",
  ],
  endpoints: (b) => ({
    // ---------- AUTH  /api/auth ----------
    register: b.mutation({ query: (v) => body("/auth/register", "POST", v) }),
    login: b.mutation({ query: (v) => body("/auth/login", "POST", v) }),
    logout: b.mutation({
      query: () => ({ url: "/auth/logout", method: "POST" }),
    }),
    forgotPassword: b.mutation({
      query: (v) => body("/auth/forgot-password", "POST", v),
    }),
    changePassword: b.mutation({
      query: (v) => body("/auth/change-password", "PATCH", v),
    }),

    // { user: {id,name,email}, entitlements: { chat } }
    getMe: b.query({ query: () => "/auth/me", transformResponse: data }),

    // ---------- PROFILE  /api/profile ----------
    getMyProfile: b.query({
      query: () => "/profile/me",
      transformResponse: data,
      providesTags: ["Profile"],
    }),
    createProfile: b.mutation({
      query: (v) => body("/profile", "POST", v),
      invalidatesTags: ["Profile"],
    }),
    updateProfile: b.mutation({
      query: (v) => body("/profile/me", "PATCH", v),
      invalidatesTags: ["Profile"],
    }),
    updateGymVisibility: b.mutation({
      query: (v) => body("/profile/gym-visibility", "PATCH", v),
      invalidatesTags: ["Profile"],
    }),
    uploadPhoto: b.mutation({
      query: (file) => {
        const fd = new FormData();
        fd.append("profilePhoto", file); // field name expected by multer's upload.single("profilePhoto")
        return { url: "/profile/photo", method: "POST", body: fd };
      },
      invalidatesTags: ["Profile"],
    }),
    deletePhoto: b.mutation({
      query: () => ({ url: "/profile/photo", method: "DELETE" }),
      invalidatesTags: ["Profile"],
    }),

    // ---------- BUDDY PREFERENCES  /api/buddy-preferences ----------
    getPreference: b.query({
      query: () => "/buddy-preferences/me",
      transformResponse: data,
      providesTags: ["Preference"],
    }),
    createPreference: b.mutation({
      query: (v) => body("/buddy-preferences", "POST", v),
      invalidatesTags: ["Preference"],
    }),
    updatePreference: b.mutation({
      query: (v) => body("/buddy-preferences/me", "PATCH", v),
      invalidatesTags: ["Preference"],
    }),
    togglePreference: b.mutation({
      query: (isActive) =>
        body("/buddy-preferences/toggle", "PATCH", { isActive }),
      invalidatesTags: ["Preference"],
    }),

    // ---------- DISCOVER  /api/buddies/discover (pages are merged in discoverSlice) ----------
    discover: b.query({
      query: ({ page = 1, limit = 20, includePassed = false }) =>
        `/buddies/discover?page=${page}&limit=${limit}${includePassed ? "&includePassed=true" : ""}`,
      keepUnusedDataFor: 0,
    }),

    unpassBuddy: b.mutation({
      query: (userId) => ({ url: `/buddies/${userId}/pass`, method: "DELETE" }),
    }),

    // ---------- PEOPLE IN MY CITY  /api/buddies/city ----------
    getCityPeople: b.query({
      query: ({ page = 1, limit = 12 } = {}) =>
        `/buddies/city?page=${page}&limit=${limit}`,
      providesTags: ["City"],
    }),

    // ---------- VIEW SOMEONE'S PROFILE  /api/profile/user/:id ----------
    getPublicProfile: b.query({
      query: (userId) => `/profile/user/${userId}`,
      transformResponse: data,
      providesTags: (r, e, userId) => [{ type: "PublicProfile", id: userId }],
    }),

    // ---------- POSTS  /api/posts ----------
    getUserPosts: b.query({
      query: ({ userId, page = 1, limit = 12 }) =>
        `/posts/user/${userId}?page=${page}&limit=${limit}`,
      providesTags: (r, e, { userId }) => [{ type: "Posts", id: userId }],
    }),
    createPost: b.mutation({
      query: ({ file, caption, visibility = "public" }) => {
        const fd = new FormData();
        fd.append("caption", caption ?? "");
        fd.append("visibility", visibility);
        fd.append("postImage", file); // multer field name (file last so text fields are parsed first)
        return { url: "/posts", method: "POST", body: fd };
      },
      invalidatesTags: (r, e, v) => [
        { type: "Posts", id: v.userId },
        "PublicProfile",
      ],
    }),
    // Likes update the grid instantly (optimistic) and settle on the server's count.
    likePost: b.mutation({
      query: ({ postId }) => ({ url: `/posts/${postId}/like`, method: "POST" }),
      invalidatesTags: (r, e, { postId }) => [
        { type: "PostLikes", id: postId },
      ],
      onQueryStarted: (
        { postId, userId, limit },
        { dispatch, queryFulfilled },
      ) =>
        optimisticLike({
          dispatch,
          queryFulfilled,
          postId,
          userId,
          limit,
          liked: true,
        }),
    }),
    unlikePost: b.mutation({
      query: ({ postId }) => ({
        url: `/posts/${postId}/like`,
        method: "DELETE",
      }),
      invalidatesTags: (r, e, { postId }) => [
        { type: "PostLikes", id: postId },
      ],
      onQueryStarted: (
        { postId, userId, limit },
        { dispatch, queryFulfilled },
      ) =>
        optimisticLike({
          dispatch,
          queryFulfilled,
          postId,
          userId,
          limit,
          liked: false,
        }),
    }),
    getPostLikes: b.query({
      query: ({ postId, limit = 30 }) =>
        `/posts/${postId}/likes?limit=${limit}`,
      providesTags: (r, e, { postId }) => [{ type: "PostLikes", id: postId }],
    }),
    setPostVisibility: b.mutation({
      query: ({ postId, visibility }) =>
        body(`/posts/${postId}/visibility`, "PATCH", { visibility }),
      invalidatesTags: (r, e, v) => [
        { type: "Posts", id: v.userId },
        "PublicProfile",
      ],
    }),
    deletePost: b.mutation({
      query: ({ postId }) => ({ url: `/posts/${postId}`, method: "DELETE" }),
      invalidatesTags: (r, e, v) => [
        { type: "Posts", id: v.userId },
        "PublicProfile",
      ],
    }),

    // ---------- INSTANTS  /api/instants (view-once photos; opening one is done in InstantViewer) ----------
    getInstantFeed: b.query({
      query: () => "/instants/feed",
      transformResponse: data,
      providesTags: ["Instants"],
    }),
    createInstant: b.mutation({
      query: ({ blob, audience, caption }) => {
        const fd = new FormData();
        fd.append("audience", audience);
        fd.append("caption", caption ?? "");
        fd.append("instant", blob, "instant.jpg");
        return { url: "/instants", method: "POST", body: fd };
      },
      invalidatesTags: ["Instants"],
    }),
    deleteInstant: b.mutation({
      query: (id) => ({ url: `/instants/${id}`, method: "DELETE" }),
      invalidatesTags: ["Instants"],
    }),

    passBuddy: b.mutation({
      query: (userId) => ({ url: `/buddies/${userId}/pass`, method: "POST" }),
    }),

    // ---------- CONNECTION REQUESTS  /api/connection-requests ----------
    sendRequest: b.mutation({
      query: (v) => body("/connection-requests", "POST", v),
      invalidatesTags: ["Requests", "PublicProfile", "City"],
    }),
    getReceived: b.query({
      query: () => "/connection-requests/received",
      transformResponse: data,
      providesTags: ["Requests"],
    }),
    getSent: b.query({
      query: () => "/connection-requests/sent",
      transformResponse: data,
      providesTags: ["Requests"],
    }),
    acceptRequest: b.mutation({
      query: (id) => ({
        url: `/connection-requests/${id}/accept`,
        method: "PATCH",
      }),
      invalidatesTags: [
        "Requests",
        "Connections",
        "PublicProfile",
        "City",
        "Instants",
      ],
    }),
    rejectRequest: b.mutation({
      query: (id) => ({
        url: `/connection-requests/${id}/reject`,
        method: "PATCH",
      }),
      invalidatesTags: ["Requests"],
    }),
    cancelRequest: b.mutation({
      query: (id) => ({
        url: `/connection-requests/${id}/cancel`,
        method: "PATCH",
      }),
      invalidatesTags: ["Requests"],
    }),

    // ---------- CONNECTIONS  /api/connections ----------
    getConnections: b.query({
      query: () => "/connections",
      transformResponse: data,
      providesTags: ["Connections"],
    }),
    getConnection: b.query({
      query: (id) => `/connections/${id}`,
      transformResponse: data,
    }),
    removeConnection: b.mutation({
      query: (id) => ({ url: `/connections/${id}`, method: "DELETE" }),
      invalidatesTags: ["Connections"],
    }),

    // ---------- CHAT HISTORY  /api/chat (live messages go over socket.io) ----------
    getMessages: b.query({
      query: ({ connectionId, page = 1, limit = 30 }) =>
        `/chat/${connectionId}/messages?page=${page}&limit=${limit}`,
      transformResponse: data,
      keepUnusedDataFor: 0,
    }),

    // ---------- NOTIFICATIONS  /api/notifications ----------
    getNotifications: b.query({
      query: ({ page = 1, limit = 20 } = {}) =>
        `/notifications?page=${page}&limit=${limit}`,
      transformResponse: data,
      providesTags: ["Notifications"],
    }),
    getUnreadCount: b.query({
      query: () => "/notifications/unread-count",
      transformResponse: (r) => r.data.unreadCount,
      providesTags: ["UnreadCount"],
    }),
    markRead: b.mutation({
      query: (id) => ({ url: `/notifications/${id}/read`, method: "PATCH" }),
      invalidatesTags: ["Notifications", "UnreadCount"],
    }),
    markAllRead: b.mutation({
      query: () => ({ url: "/notifications/read-all", method: "PATCH" }),
      invalidatesTags: ["Notifications", "UnreadCount"],
    }),

    // ---------- BLOCKS  /api/blocks ----------
    getBlocked: b.query({
      query: () => "/blocks",
      transformResponse: data,
      providesTags: ["Blocks"],
    }),
    blockUser: b.mutation({
      query: (id) => ({ url: `/blocks/${id}`, method: "POST" }),
      invalidatesTags: ["Blocks", "Connections", "Requests"],
    }),
    unblockUser: b.mutation({
      query: (id) => ({ url: `/blocks/${id}`, method: "DELETE" }),
      invalidatesTags: ["Blocks"],
    }),

    // ---------- REPORTS  /api/reports ----------
    reportUser: b.mutation({
      query: ({ userId, ...v }) => body(`/reports/${userId}`, "POST", v),
      invalidatesTags: ["Reports"],
    }),
    getMyReports: b.query({
      query: () => "/reports/my-reports",
      transformResponse: data,
      providesTags: ["Reports"],
    }),

    // ---------- ACCOUNT  /api/account ----------
    deactivateAccount: b.mutation({
      query: () => ({ url: "/account/deactivate", method: "PATCH" }),
    }),
    deleteAccount: b.mutation({
      query: () =>
        body("/account/delete", "DELETE", { confirmation: "DELETE" }),
    }),
  }),
});

export const {
  useRegisterMutation,
  useLoginMutation,
  useLogoutMutation,
  useForgotPasswordMutation,
  useChangePasswordMutation,
  useGetMyProfileQuery,
  useCreateProfileMutation,
  useUpdateProfileMutation,
  useUpdateGymVisibilityMutation,
  useUploadPhotoMutation,
  useDeletePhotoMutation,
  useGetPreferenceQuery,
  useCreatePreferenceMutation,
  useUpdatePreferenceMutation,
  useTogglePreferenceMutation,
  useGetMeQuery,
  useLazyDiscoverQuery,
  usePassBuddyMutation,
  useUnpassBuddyMutation,
  useGetCityPeopleQuery,
  useGetPublicProfileQuery,
  useGetUserPostsQuery,
  useCreatePostMutation,
  useDeletePostMutation,
  useGetInstantFeedQuery,
  useCreateInstantMutation,
  useDeleteInstantMutation,
  useLikePostMutation,
  useUnlikePostMutation,
  useGetPostLikesQuery,
  useSetPostVisibilityMutation,
  useSendRequestMutation,
  useGetReceivedQuery,
  useGetSentQuery,
  useAcceptRequestMutation,
  useRejectRequestMutation,
  useCancelRequestMutation,
  useGetConnectionsQuery,
  useGetConnectionQuery,
  useRemoveConnectionMutation,
  useLazyGetMessagesQuery,
  useGetNotificationsQuery,
  useGetUnreadCountQuery,
  useMarkReadMutation,
  useMarkAllReadMutation,
  useGetBlockedQuery,
  useBlockUserMutation,
  useUnblockUserMutation,
  useReportUserMutation,
  useGetMyReportsQuery,
  useDeactivateAccountMutation,
  useDeleteAccountMutation,
} = api;
