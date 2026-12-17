import { renderToString } from "react-dom/server";
import { Provider, useDispatch, useSelector } from "react-redux";
import { Link, Outlet, Route, Routes, StaticRouter, useLocation, useParams, useRouteError } from "react-router-dom";
import { configureStore, createAsyncThunk, createSelector, createSlice } from "@reduxjs/toolkit";
import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";
import { Fragment, useEffect, useLayoutEffect, useRef, useState } from "react";
import { Toaster } from "react-hot-toast";
import Lenis from "lenis";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { Fragment as Fragment$1, jsx, jsxs } from "react/jsx-runtime";
import { motion } from "framer-motion";
import { ArrowRight, Check, ChevronDown, Dumbbell, Flame, LoaderCircle, MapPin, MessageCircle, Moon, ShieldCheck, Sun, UserRound, X } from "lucide-react";
import clsx from "clsx";
// src/app/api.js
var API_URL = "https://gymbuddy-backend-075c.onrender.com/api";
var rawBaseQuery = fetchBaseQuery({
	baseUrl: API_URL,
	credentials: "include"
});
var inflight = null;
var refreshSession = () => {
	if (!inflight) inflight = fetch(`${API_URL}/auth/refresh-token`, {
		method: "POST",
		credentials: "include"
	}).then((r) => r.ok).catch(() => false).finally(() => {
		inflight = null;
	});
	return inflight;
};
var baseQueryWithReauth = async (args, api, extra) => {
	let result = await rawBaseQuery(args, api, extra);
	const url = typeof args === "string" ? args : args.url;
	if (result.error?.status === 401 && !url.startsWith("/auth/")) {
		if (await refreshSession()) result = await rawBaseQuery(args, api, extra);
		else api.dispatch({ type: "auth/sessionExpired" });
	}
	return result;
};
var data = (r) => r.data;
var optimisticLike = async ({ dispatch, queryFulfilled, postId, userId, limit, liked }) => {
	const patch = (change) => dispatch(api.util.updateQueryData("getUserPosts", {
		userId,
		limit
	}, (draft) => {
		const post = draft.data.find((p) => p._id === postId);
		if (post) change(post);
	}));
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
var body = (url, method, b) => ({
	url,
	method,
	body: b
});
var api = createApi({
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
		"City"
	],
	endpoints: (b) => ({
		register: b.mutation({ query: (v) => body("/auth/register", "POST", v) }),
		login: b.mutation({ query: (v) => body("/auth/login", "POST", v) }),
		logout: b.mutation({ query: () => ({
			url: "/auth/logout",
			method: "POST"
		}) }),
		forgotPassword: b.mutation({ query: (v) => body("/auth/forgot-password", "POST", v) }),
		changePassword: b.mutation({ query: (v) => body("/auth/change-password", "PATCH", v) }),
		getMe: b.query({
			query: () => "/auth/me",
			transformResponse: data
		}),
		getMyProfile: b.query({
			query: () => "/profile/me",
			transformResponse: data,
			providesTags: ["Profile"]
		}),
		createProfile: b.mutation({
			query: (v) => body("/profile", "POST", v),
			invalidatesTags: ["Profile"]
		}),
		updateProfile: b.mutation({
			query: (v) => body("/profile/me", "PATCH", v),
			invalidatesTags: ["Profile"]
		}),
		updateGymVisibility: b.mutation({
			query: (v) => body("/profile/gym-visibility", "PATCH", v),
			invalidatesTags: ["Profile"]
		}),
		uploadPhoto: b.mutation({
			query: (file) => {
				const fd = new FormData();
				fd.append("profilePhoto", file);
				return {
					url: "/profile/photo",
					method: "POST",
					body: fd
				};
			},
			invalidatesTags: ["Profile"]
		}),
		deletePhoto: b.mutation({
			query: () => ({
				url: "/profile/photo",
				method: "DELETE"
			}),
			invalidatesTags: ["Profile"]
		}),
		getPreference: b.query({
			query: () => "/buddy-preferences/me",
			transformResponse: data,
			providesTags: ["Preference"]
		}),
		createPreference: b.mutation({
			query: (v) => body("/buddy-preferences", "POST", v),
			invalidatesTags: ["Preference"]
		}),
		updatePreference: b.mutation({
			query: (v) => body("/buddy-preferences/me", "PATCH", v),
			invalidatesTags: ["Preference"]
		}),
		togglePreference: b.mutation({
			query: (isActive) => body("/buddy-preferences/toggle", "PATCH", { isActive }),
			invalidatesTags: ["Preference"]
		}),
		discover: b.query({
			query: ({ page = 1, limit = 20, includePassed = false }) => `/buddies/discover?page=${page}&limit=${limit}${includePassed ? "&includePassed=true" : ""}`,
			keepUnusedDataFor: 0
		}),
		unpassBuddy: b.mutation({ query: (userId) => ({
			url: `/buddies/${userId}/pass`,
			method: "DELETE"
		}) }),
		getCityPeople: b.query({
			query: ({ page = 1, limit = 12 } = {}) => `/buddies/city?page=${page}&limit=${limit}`,
			providesTags: ["City"]
		}),
		getPublicProfile: b.query({
			query: (userId) => `/profile/user/${userId}`,
			transformResponse: data,
			providesTags: (r, e, userId) => [{
				type: "PublicProfile",
				id: userId
			}]
		}),
		getUserPosts: b.query({
			query: ({ userId, page = 1, limit = 12 }) => `/posts/user/${userId}?page=${page}&limit=${limit}`,
			providesTags: (r, e, { userId }) => [{
				type: "Posts",
				id: userId
			}]
		}),
		createPost: b.mutation({
			query: ({ file, caption, visibility = "public" }) => {
				const fd = new FormData();
				fd.append("caption", caption ?? "");
				fd.append("visibility", visibility);
				fd.append("postImage", file);
				return {
					url: "/posts",
					method: "POST",
					body: fd
				};
			},
			invalidatesTags: (r, e, v) => [{
				type: "Posts",
				id: v.userId
			}, "PublicProfile"]
		}),
		likePost: b.mutation({
			query: ({ postId }) => ({
				url: `/posts/${postId}/like`,
				method: "POST"
			}),
			invalidatesTags: (r, e, { postId }) => [{
				type: "PostLikes",
				id: postId
			}],
			onQueryStarted: ({ postId, userId, limit }, { dispatch, queryFulfilled }) => optimisticLike({
				dispatch,
				queryFulfilled,
				postId,
				userId,
				limit,
				liked: true
			})
		}),
		unlikePost: b.mutation({
			query: ({ postId }) => ({
				url: `/posts/${postId}/like`,
				method: "DELETE"
			}),
			invalidatesTags: (r, e, { postId }) => [{
				type: "PostLikes",
				id: postId
			}],
			onQueryStarted: ({ postId, userId, limit }, { dispatch, queryFulfilled }) => optimisticLike({
				dispatch,
				queryFulfilled,
				postId,
				userId,
				limit,
				liked: false
			})
		}),
		getPostLikes: b.query({
			query: ({ postId, limit = 30 }) => `/posts/${postId}/likes?limit=${limit}`,
			providesTags: (r, e, { postId }) => [{
				type: "PostLikes",
				id: postId
			}]
		}),
		setPostVisibility: b.mutation({
			query: ({ postId, visibility }) => body(`/posts/${postId}/visibility`, "PATCH", { visibility }),
			invalidatesTags: (r, e, v) => [{
				type: "Posts",
				id: v.userId
			}, "PublicProfile"]
		}),
		deletePost: b.mutation({
			query: ({ postId }) => ({
				url: `/posts/${postId}`,
				method: "DELETE"
			}),
			invalidatesTags: (r, e, v) => [{
				type: "Posts",
				id: v.userId
			}, "PublicProfile"]
		}),
		getInstantFeed: b.query({
			query: () => "/instants/feed",
			transformResponse: data,
			providesTags: ["Instants"]
		}),
		createInstant: b.mutation({
			query: ({ blob, audience, caption }) => {
				const fd = new FormData();
				fd.append("audience", audience);
				fd.append("caption", caption ?? "");
				fd.append("instant", blob, "instant.jpg");
				return {
					url: "/instants",
					method: "POST",
					body: fd
				};
			},
			invalidatesTags: ["Instants"]
		}),
		deleteInstant: b.mutation({
			query: (id) => ({
				url: `/instants/${id}`,
				method: "DELETE"
			}),
			invalidatesTags: ["Instants"]
		}),
		passBuddy: b.mutation({ query: (userId) => ({
			url: `/buddies/${userId}/pass`,
			method: "POST"
		}) }),
		sendRequest: b.mutation({
			query: (v) => body("/connection-requests", "POST", v),
			invalidatesTags: [
				"Requests",
				"PublicProfile",
				"City"
			]
		}),
		getReceived: b.query({
			query: () => "/connection-requests/received",
			transformResponse: data,
			providesTags: ["Requests"]
		}),
		getSent: b.query({
			query: () => "/connection-requests/sent",
			transformResponse: data,
			providesTags: ["Requests"]
		}),
		acceptRequest: b.mutation({
			query: (id) => ({
				url: `/connection-requests/${id}/accept`,
				method: "PATCH"
			}),
			invalidatesTags: [
				"Requests",
				"Connections",
				"PublicProfile",
				"City",
				"Instants"
			]
		}),
		rejectRequest: b.mutation({
			query: (id) => ({
				url: `/connection-requests/${id}/reject`,
				method: "PATCH"
			}),
			invalidatesTags: ["Requests"]
		}),
		cancelRequest: b.mutation({
			query: (id) => ({
				url: `/connection-requests/${id}/cancel`,
				method: "PATCH"
			}),
			invalidatesTags: ["Requests"]
		}),
		getConnections: b.query({
			query: () => "/connections",
			transformResponse: data,
			providesTags: ["Connections"]
		}),
		getConnection: b.query({
			query: (id) => `/connections/${id}`,
			transformResponse: data
		}),
		removeConnection: b.mutation({
			query: (id) => ({
				url: `/connections/${id}`,
				method: "DELETE"
			}),
			invalidatesTags: ["Connections"]
		}),
		getMessages: b.query({
			query: ({ connectionId, page = 1, limit = 30 }) => `/chat/${connectionId}/messages?page=${page}&limit=${limit}`,
			transformResponse: data,
			keepUnusedDataFor: 0
		}),
		getNotifications: b.query({
			query: ({ page = 1, limit = 20 } = {}) => `/notifications?page=${page}&limit=${limit}`,
			transformResponse: data,
			providesTags: ["Notifications"]
		}),
		getUnreadCount: b.query({
			query: () => "/notifications/unread-count",
			transformResponse: (r) => r.data.unreadCount,
			providesTags: ["UnreadCount"]
		}),
		markRead: b.mutation({
			query: (id) => ({
				url: `/notifications/${id}/read`,
				method: "PATCH"
			}),
			invalidatesTags: ["Notifications", "UnreadCount"]
		}),
		markAllRead: b.mutation({
			query: () => ({
				url: "/notifications/read-all",
				method: "PATCH"
			}),
			invalidatesTags: ["Notifications", "UnreadCount"]
		}),
		getBlocked: b.query({
			query: () => "/blocks",
			transformResponse: data,
			providesTags: ["Blocks"]
		}),
		blockUser: b.mutation({
			query: (id) => ({
				url: `/blocks/${id}`,
				method: "POST"
			}),
			invalidatesTags: [
				"Blocks",
				"Connections",
				"Requests"
			]
		}),
		unblockUser: b.mutation({
			query: (id) => ({
				url: `/blocks/${id}`,
				method: "DELETE"
			}),
			invalidatesTags: ["Blocks"]
		}),
		reportUser: b.mutation({
			query: ({ userId, ...v }) => body(`/reports/${userId}`, "POST", v),
			invalidatesTags: ["Reports"]
		}),
		getMyReports: b.query({
			query: () => "/reports/my-reports",
			transformResponse: data,
			providesTags: ["Reports"]
		}),
		deactivateAccount: b.mutation({ query: () => ({
			url: "/account/deactivate",
			method: "PATCH"
		}) }),
		deleteAccount: b.mutation({ query: () => body("/account/delete", "DELETE", { confirmation: "DELETE" }) })
	})
});
var { useRegisterMutation, useLoginMutation, useLogoutMutation, useForgotPasswordMutation, useChangePasswordMutation, useGetMyProfileQuery, useCreateProfileMutation, useUpdateProfileMutation, useUpdateGymVisibilityMutation, useUploadPhotoMutation, useDeletePhotoMutation, useGetPreferenceQuery, useCreatePreferenceMutation, useUpdatePreferenceMutation, useTogglePreferenceMutation, useGetMeQuery, useLazyDiscoverQuery, usePassBuddyMutation, useUnpassBuddyMutation, useGetCityPeopleQuery, useGetPublicProfileQuery, useGetUserPostsQuery, useCreatePostMutation, useDeletePostMutation, useGetInstantFeedQuery, useCreateInstantMutation, useDeleteInstantMutation, useLikePostMutation, useUnlikePostMutation, useGetPostLikesQuery, useSetPostVisibilityMutation, useSendRequestMutation, useGetReceivedQuery, useGetSentQuery, useAcceptRequestMutation, useRejectRequestMutation, useCancelRequestMutation, useGetConnectionsQuery, useGetConnectionQuery, useRemoveConnectionMutation, useLazyGetMessagesQuery, useGetNotificationsQuery, useGetUnreadCountQuery, useMarkReadMutation, useMarkAllReadMutation, useGetBlockedQuery, useBlockUserMutation, useUnblockUserMutation, useReportUserMutation, useGetMyReportsQuery, useDeactivateAccountMutation, useDeleteAccountMutation } = api;
// src/features/auth/authSlice.js
var read = () => {
	try {
		return JSON.parse(localStorage.getItem("gb-user"));
	} catch {
		return null;
	}
};
var write = (u) => {
	try {
		if (u) localStorage.setItem("gb-user", JSON.stringify(u));
		else localStorage.removeItem("gb-user");
	} catch {}
};
/**
* Backend has no /auth/me. GET /profile/me does the job:
*  200 → logged in + profile exists, 404 → logged in but needs onboarding,
*  401 (after a failed silent refresh) → guest.
*/
var probe = async (dispatch) => {
	const req = dispatch(api.endpoints.getMyProfile.initiate(void 0, { forceRefetch: true }));
	const res = await req;
	req.unsubscribe();
	if (!res.error) return {
		authed: true,
		hasProfile: true
	};
	if (res.error.status === 404) return {
		authed: true,
		hasProfile: false
	};
	return {
		authed: false,
		hasProfile: null
	};
};
var bootstrapSession = createAsyncThunk("auth/bootstrap", (_, { dispatch }) => probe(dispatch));
var checkProfile = createAsyncThunk("auth/checkProfile", (_, { dispatch }) => probe(dispatch));
var initial = {
	user: read(),
	status: "loading",
	hasProfile: null
};
var slice$2 = createSlice({
	name: "auth",
	initialState: initial,
	reducers: {
		loggedIn(state, { payload }) {
			state.user = payload;
			state.status = "authenticated";
			state.hasProfile = null;
			write(payload);
		},
		profileCreated(state) {
			state.hasProfile = true;
		},
		loggedOut(state) {
			state.user = null;
			state.status = "guest";
			state.hasProfile = null;
			write(null);
		}
	},
	extraReducers: (b) => {
		b.addCase(bootstrapSession.fulfilled, (s, { payload }) => {
			s.status = payload.authed ? "authenticated" : "guest";
			s.hasProfile = payload.hasProfile;
			if (!payload.authed) {
				s.user = null;
				write(null);
			}
		});
		b.addCase(bootstrapSession.rejected, (s) => {
			s.status = "guest";
		});
		b.addCase(checkProfile.fulfilled, (s, { payload }) => {
			if (!payload.authed) {
				s.status = "guest";
				s.user = null;
				write(null);
			} else s.hasProfile = payload.hasProfile;
		});
		b.addCase("auth/sessionExpired", (s) => {
			s.status = "guest";
			s.user = null;
			s.hasProfile = null;
			write(null);
		});
	}
});
var { loggedIn, loggedOut, profileCreated } = slice$2.actions;
var authSlice_default = slice$2.reducer;
// src/features/theme/themeSlice.js
var saved = () => {
	try {
		return localStorage.getItem("gb-theme") || "dark";
	} catch {
		return "dark";
	}
};
var slice$1 = createSlice({
	name: "theme",
	initialState: { mode: saved() },
	reducers: { toggleTheme(s) {
		s.mode = s.mode === "dark" ? "light" : "dark";
	} }
});
var { toggleTheme } = slice$1.actions;
var themeSlice_default = slice$1.reducer;
// src/features/discover/discoverSlice.js
var DAY = 864e5;
var loadPassed = () => {
	try {
		const raw = JSON.parse(localStorage.getItem("gb-passed") || "{}");
		const now = Date.now();
		return Object.fromEntries(Object.entries(raw).filter(([, t]) => now - t < DAY));
	} catch {
		return {};
	}
};
var savePassed = (p) => {
	try {
		localStorage.setItem("gb-passed", JSON.stringify(p));
	} catch {}
};
var loadMode = () => {
	try {
		return localStorage.getItem("gb-discover-mode") || "swipe";
	} catch {
		return "swipe";
	}
};
var fresh = {
	items: [],
	page: 0,
	hasNext: true
};
var slice = createSlice({
	name: "discover",
	initialState: {
		...fresh,
		mode: loadMode(),
		sort: "match",
		passed: loadPassed(),
		sent: [],
		undo: []
	},
	reducers: {
		setMode(s, { payload }) {
			if (s.mode === payload) return;
			s.mode = payload;
			Object.assign(s, fresh);
			try {
				localStorage.setItem("gb-discover-mode", payload);
			} catch {}
		},
		setSort(s, { payload }) {
			s.sort = payload;
		},
		passBuddy(s, { payload }) {
			s.passed[payload] = Date.now();
			s.undo.push(payload);
			if (s.undo.length > 10) s.undo.shift();
			savePassed(s.passed);
		},
		undoPass(s) {
			const id = s.undo.pop();
			if (id) {
				delete s.passed[id];
				savePassed(s.passed);
			}
		},
		markSent(s, { payload }) {
			if (!s.sent.includes(payload)) s.sent.push(payload);
		},
		unmarkSent(s, { payload }) {
			s.sent = s.sent.filter((id) => id !== payload);
		},
		resetDiscover(s) {
			Object.assign(s, fresh);
			s.sent = [];
			s.undo = [];
		}
	},
	extraReducers: (b) => {
		b.addMatcher(api.endpoints.discover.matchFulfilled, (s, { payload, meta }) => {
			const page = meta.arg.originalArgs.page ?? 1;
			const incoming = payload.data ?? [];
			if (page === 1) s.items = incoming;
			else {
				const seen = new Set(s.items.map((i) => i.userId));
				s.items.push(...incoming.filter((i) => !seen.has(i.userId)));
			}
			s.page = page;
			s.hasNext = Boolean(payload.pagination?.hasNextPage);
		});
	}
});
var { setMode, setSort, passBuddy, undoPass, markSent, unmarkSent, resetDiscover } = slice.actions;
var discoverSlice_default = slice.reducer;
createSelector([
	(s) => s.discover.items,
	(s) => s.discover.passed,
	(s) => s.discover.sent,
	(s) => s.discover.sort,
	(s) => s.discover.mode
], (items, passed, sent, sort, mode) => {
	const list = items.filter((i) => !sent.includes(i.userId) && (mode === "feed" || !passed[i.userId]));
	if (mode === "feed" && sort === "distance") return [...list].sort((a, b) => (a.distanceKm ?? 1e9) - (b.distanceKm ?? 1e9));
	return list;
});
// src/app/store.js
var store = configureStore({
	reducer: {
		[api.reducerPath]: api.reducer,
		auth: authSlice_default,
		theme: themeSlice_default,
		discover: discoverSlice_default
	},
	middleware: (gdm) => gdm().concat(api.middleware)
});
// src/lib/gsap.js
gsap.registerPlugin(ScrollTrigger);
var prefersReducedMotion = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
// src/components/motion/SmoothScroll.jsx
/** Lenis smooth scroll driven by GSAP's ticker so ScrollTrigger stays in sync. */
function SmoothScroll() {
	const { pathname } = useLocation();
	useEffect(() => {
		if (prefersReducedMotion()) return;
		const lenis = new Lenis({
			lerp: .09,
			wheelMultiplier: .95
		});
		window.__lenis = lenis;
		lenis.on("scroll", ScrollTrigger.update);
		const tick = (t) => lenis.raf(t * 1e3);
		gsap.ticker.add(tick);
		gsap.ticker.lagSmoothing(0);
		return () => {
			gsap.ticker.remove(tick);
			lenis.destroy();
			window.__lenis = null;
		};
	}, []);
	useEffect(() => {
		if (window.__lenis) window.__lenis.scrollTo(0, { immediate: true });
		else window.scrollTo(0, 0);
		const id = setTimeout(() => ScrollTrigger.refresh(), 120);
		return () => clearTimeout(id);
	}, [pathname]);
	return null;
}
var scrollToId = (id) => {
	const el = document.getElementById(id);
	if (!el) return;
	if (window.__lenis) window.__lenis.scrollTo(el, {
		offset: -70,
		duration: 1.4
	});
	else el.scrollIntoView({ behavior: "smooth" });
};
// src/seo/site.js
var SITE = {
	name: "GymBuddy",
	url: "https://gymbuddy-frontend.vercel.app".replace(/\/+$/, ""),
	lang: "en-IN",
	locale: "en_IN",
	country: "IN",
	tagline: "Find a gym partner near you",
	description: "GymBuddy matches you with gym partners nearby by fitness goal, experience level, workout style and distance. Swipe, chat and train together. Free to join.",
	shortDefinition: "GymBuddy is an app that helps you find a gym partner near you. You describe your fitness goal, experience level, workout style and location, and GymBuddy shows people nearby who fit what you are looking for.",
	themeColor: "#09090a",
	ogImage: "/og-image.png",
	logo: "/icon-512.png",
	twitterHandle: "",
	sameAs: []
};
var SEO_CITIES = [{
	slug: "bhopal",
	name: "Bhopal",
	state: "Madhya Pradesh",
	region: "IN-MP",
	lat: 23.2599,
	lng: 77.4126,
	neighbours: ["indore"],
	blurb: "Bhopal has a growing gym and fitness scene, from neighbourhood gyms to bigger fitness centres. GymBuddy helps you find someone in the city who trains like you do."
}, {
	slug: "indore",
	name: "Indore",
	state: "Madhya Pradesh",
	region: "IN-MP",
	lat: 22.7196,
	lng: 75.8577,
	neighbours: ["bhopal"],
	blurb: "Indore is one of Madhya Pradesh's busiest cities, with plenty of gyms and people trying to stay consistent. GymBuddy helps you find a training partner nearby."
}];
var getCity = (slug) => SEO_CITIES.find((c) => c.slug === slug);
var FEATURES = [
	"Matches by fitness goal, experience level and workout style",
	"Only shows people within the distance you choose (1 to 50 km)",
	"Swipe deck and a feed of people near you",
	"Chat opens after a buddy request is accepted",
	"Instants: view-once photos with filters, sent to connections or people in your city",
	"Photo posts with likes, visible to everyone or to connections only",
	"Block and report tools, and a switch to hide your profile"
];
var FAQ = [
	{
		q: "What is GymBuddy?",
		a: SITE.shortDefinition
	},
	{
		q: "How does GymBuddy find gym partners?",
		a: "GymBuddy only suggests people whose preferences fit yours and whom you fit too. It checks the distance you set, then ranks matches by how well your goals, experience level and workout style line up, and shows the closest, most compatible people first."
	},
	{
		q: "Is GymBuddy free?",
		a: "GymBuddy is free to join and use right now. Some features may move to a paid plan in the future."
	},
	{
		q: "Does GymBuddy share my exact location?",
		a: "No. Other members only see roughly how many kilometres away you are and your city, never your coordinates. Your gym name stays hidden unless you choose to show it, and you can hide your profile from people you have not connected with at any time."
	},
	{
		q: "What are Instants?",
		a: "Instants are photos that each person can open only once. You take the photo in the app, add a filter, and send it to your connections or to everyone in your city. Unopened instants disappear after 24 hours, and you can unsend one at any time."
	},
	{
		q: "How do I stay safe when meeting a gym partner?",
		a: "Chat only opens after both of you agree to connect. You can block or report any profile, hide your own profile from people you have not connected with, and keep your gym name private. We recommend meeting at a gym or another public place for the first session."
	},
	{
		q: "Which workouts does GymBuddy support?",
		a: "Weight training, cardio, CrossFit, calisthenics, yoga and functional training. Your goal can be weight loss, weight gain, muscle gain, strength, general fitness or endurance."
	},
	{
		q: "Which cities does GymBuddy work in?",
		a: "GymBuddy matches by distance, so it works in any city where other members are nearby. The more people train in your area, the more matches you will see."
	}
];
var cityFaq = (city) => [
	{
		q: `How do I find a gym partner in ${city.name}?`,
		a: `Create a free GymBuddy profile, choose your goal, experience level and workout style, and set ${city.name} as your city. GymBuddy then shows people nearby who match, and you can send a buddy request. Once they accept, you can chat and plan a session.`
	},
	{
		q: `Is GymBuddy free to use in ${city.name}?`,
		a: "Yes. GymBuddy is free to join and use right now."
	},
	{
		q: `Will I see people from outside ${city.name}?`,
		a: `Suggestions only include members within the distance you set, from 1 to 50 km. The "People in ${city.name}" list shows members in your city, nearest first, and only members who keep their profile visible appear.`
	},
	{
		q: "Can I keep my gym private?",
		a: "Yes. Your gym name is hidden unless you turn it on, and other members only see an approximate distance, never your exact location."
	}
];
var PUBLIC_PATHS = ["/", ...SEO_CITIES.map((c) => `/gym-buddy/${c.slug}`)];
var PRIVATE_PREFIXES = [
	"/discover",
	"/requests",
	"/buddies",
	"/chat",
	"/notifications",
	"/profile",
	"/preferences",
	"/settings",
	"/onboarding",
	"/u/",
	"/auth/",
	"/pricing"
];
var AI_CRAWLERS = [
	"OAI-SearchBot",
	"ChatGPT-User",
	"PerplexityBot",
	"Perplexity-User",
	"Claude-SearchBot",
	"Claude-User",
	"GPTBot",
	"ClaudeBot",
	"Google-Extended",
	"Applebot-Extended",
	"meta-externalagent"
];
// src/seo/meta.js
var abs = (path) => `${SITE.url}${path === "/" ? "" : path}`;
var absUrl = (path) => path === "/" ? `${SITE.url}/` : `${SITE.url}${path}`;
var faqLd = (items) => ({
	"@type": "FAQPage",
	mainEntity: items.map(({ q, a }) => ({
		"@type": "Question",
		name: q,
		acceptedAnswer: {
			"@type": "Answer",
			text: a
		}
	}))
});
var organizationLd = () => ({
	"@type": "Organization",
	"@id": `${SITE.url}/#organization`,
	name: SITE.name,
	url: `${SITE.url}/`,
	logo: {
		"@type": "ImageObject",
		url: abs(SITE.logo),
		width: 512,
		height: 512
	},
	...SITE.sameAs.length ? { sameAs: SITE.sameAs } : {}
});
var websiteLd = () => ({
	"@type": "WebSite",
	"@id": `${SITE.url}/#website`,
	url: `${SITE.url}/`,
	name: SITE.name,
	description: SITE.description,
	inLanguage: SITE.lang,
	publisher: { "@id": `${SITE.url}/#organization` }
});
var applicationLd = (extra = {}) => ({
	"@type": "SoftwareApplication",
	"@id": `${SITE.url}/#app`,
	name: SITE.name,
	description: SITE.shortDefinition,
	applicationCategory: "HealthApplication",
	operatingSystem: "Web",
	url: `${SITE.url}/`,
	inLanguage: SITE.lang,
	featureList: FEATURES,
	offers: {
		"@type": "Offer",
		price: "0",
		priceCurrency: "INR"
	},
	publisher: { "@id": `${SITE.url}/#organization` },
	...extra
});
var NOINDEX = "noindex, nofollow";
var INDEX = "index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1";
var homeMeta = () => ({
	path: "/",
	title: "GymBuddy: Find a Gym Partner Near You | Workout Buddy App",
	description: SITE.description,
	robots: INDEX,
	jsonLd: {
		"@context": "https://schema.org",
		"@graph": [
			organizationLd(),
			websiteLd(),
			applicationLd(),
			faqLd(FAQ)
		]
	}
});
var cityMeta = (city) => {
	const path = `/gym-buddy/${city.slug}`;
	const title = `Find a Gym Partner in ${city.name} | GymBuddy`;
	const description = `Looking for a gym partner in ${city.name}? GymBuddy matches you with lifters nearby by goal, experience and workout style. Swipe, chat and train together.`;
	return {
		path,
		title,
		description,
		robots: INDEX,
		geo: {
			region: city.region,
			placename: `${city.name}, ${city.state}`,
			lat: city.lat,
			lng: city.lng
		},
		jsonLd: {
			"@context": "https://schema.org",
			"@graph": [
				organizationLd(),
				websiteLd(),
				{
					"@type": "WebPage",
					"@id": `${absUrl(path)}#webpage`,
					url: absUrl(path),
					name: title,
					description,
					inLanguage: SITE.lang,
					isPartOf: { "@id": `${SITE.url}/#website` },
					about: { "@id": `${SITE.url}/#app` },
					breadcrumb: { "@id": `${absUrl(path)}#breadcrumb` }
				},
				applicationLd({ areaServed: {
					"@type": "City",
					name: city.name,
					containedInPlace: {
						"@type": "State",
						name: city.state
					}
				} }),
				{
					"@type": "BreadcrumbList",
					"@id": `${absUrl(path)}#breadcrumb`,
					itemListElement: [{
						"@type": "ListItem",
						position: 1,
						name: SITE.name,
						item: `${SITE.url}/`
					}, {
						"@type": "ListItem",
						position: 2,
						name: `Gym partner in ${city.name}`,
						item: absUrl(path)
					}]
				},
				faqLd(cityFaq(city))
			]
		}
	};
};
var privateMeta = (pathname, title) => ({
	path: pathname,
	title,
	description: SITE.description,
	robots: NOINDEX,
	jsonLd: null
});
var AUTH_TITLES = {
	"/login": "Log in | GymBuddy",
	"/register": "Create your GymBuddy account",
	"/forgot-password": "Reset your password | GymBuddy"
};
/** Everything the <head> needs for a URL. Used by the browser (route changes) and by the prerender step. */
function getMeta(pathname) {
	const path = pathname.length > 1 ? pathname.replace(/\/+$/, "") : pathname;
	if (path === "/") return homeMeta();
	const cityMatch = path.match(/^\/gym-buddy\/([a-z-]+)$/);
	if (cityMatch && getCity(cityMatch[1])) return cityMeta(getCity(cityMatch[1]));
	if (AUTH_TITLES[path]) return {
		...privateMeta(path, AUTH_TITLES[path]),
		robots: "noindex, follow"
	};
	if (PRIVATE_PREFIXES.some((p) => path === p.replace(/\/$/, "") || path.startsWith(p))) return privateMeta(path, "GymBuddy");
	return privateMeta(path, "Page not found | GymBuddy");
}
// src/seo/head.js
function headTags(meta) {
	const url = absUrl(meta.path);
	const image = `${SITE.url}${SITE.ogImage}`;
	const indexable = !meta.robots.startsWith("noindex");
	const tags = [{
		tag: "meta",
		name: "description",
		content: meta.description
	}, {
		tag: "meta",
		name: "robots",
		content: meta.robots
	}];
	if (indexable) {
		tags.push({
			tag: "link",
			rel: "canonical",
			href: url
		}, {
			tag: "link",
			rel: "alternate",
			hreflang: SITE.lang,
			href: url
		}, {
			tag: "link",
			rel: "alternate",
			hreflang: "x-default",
			href: url
		}, {
			tag: "meta",
			property: "og:type",
			content: "website"
		}, {
			tag: "meta",
			property: "og:site_name",
			content: SITE.name
		}, {
			tag: "meta",
			property: "og:locale",
			content: SITE.locale
		}, {
			tag: "meta",
			property: "og:title",
			content: meta.title
		}, {
			tag: "meta",
			property: "og:description",
			content: meta.description
		}, {
			tag: "meta",
			property: "og:url",
			content: url
		}, {
			tag: "meta",
			property: "og:image",
			content: image
		}, {
			tag: "meta",
			property: "og:image:width",
			content: "1200"
		}, {
			tag: "meta",
			property: "og:image:height",
			content: "630"
		}, {
			tag: "meta",
			property: "og:image:alt",
			content: `${SITE.name}: ${SITE.tagline}`
		}, {
			tag: "meta",
			name: "twitter:card",
			content: "summary_large_image"
		}, {
			tag: "meta",
			name: "twitter:title",
			content: meta.title
		}, {
			tag: "meta",
			name: "twitter:description",
			content: meta.description
		}, {
			tag: "meta",
			name: "twitter:image",
			content: image
		});
		if (SITE.twitterHandle) tags.push({
			tag: "meta",
			name: "twitter:site",
			content: SITE.twitterHandle
		});
	}
	if (meta.geo) tags.push({
		tag: "meta",
		name: "geo.region",
		content: meta.geo.region
	}, {
		tag: "meta",
		name: "geo.placename",
		content: meta.geo.placename
	}, {
		tag: "meta",
		name: "geo.position",
		content: `${meta.geo.lat};${meta.geo.lng}`
	}, {
		tag: "meta",
		name: "ICBM",
		content: `${meta.geo.lat}, ${meta.geo.lng}`
	});
	if (meta.jsonLd) tags.push({
		tag: "script",
		type: "application/ld+json",
		json: meta.jsonLd
	});
	return tags;
}
var escapeAttr = (v) => String(v).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
var escapeText = (v) => String(v).replace(/&/g, "&amp;").replace(/</g, "&lt;");
function toHtml(meta) {
	const body = headTags(meta).map(({ tag, json, ...attrs }) => {
		if (tag === "script") return `<script data-seo type="application/ld+json">${JSON.stringify(json).replace(/</g, "\\u003c")}<\/script>`;
		return `<${tag} data-seo ${Object.entries(attrs).map(([k, v]) => `${k}="${escapeAttr(v)}"`).join(" ")}>`;
	}).join("\n    ");
	return `<title>${escapeText(meta.title)}</title>\n    ${body}`;
}
function applyToDom(meta) {
	document.title = meta.title;
	document.head.querySelectorAll("[data-seo]").forEach((el) => el.remove());
	headTags(meta).forEach(({ tag, json, ...attrs }) => {
		const el = document.createElement(tag);
		el.setAttribute("data-seo", "");
		if (tag === "script") {
			el.type = "application/ld+json";
			el.textContent = JSON.stringify(json);
		} else Object.entries(attrs).forEach(([k, v]) => el.setAttribute(k, v));
		document.head.appendChild(el);
	});
}
// src/seo/useSeo.js
/** Keeps <title>, description, canonical, robots, Open Graph and JSON-LD in step with the current route. */
function useSeo() {
	const { pathname } = useLocation();
	useEffect(() => {
		applyToDom(getMeta(pathname));
	}, [pathname]);
}
// src/components/layout/RootLayout.jsx
function RootLayout() {
	const mode = useSelector((s) => s.theme.mode);
	useSeo();
	useEffect(() => {
		delete document.getElementById("root")?.dataset.prerendered;
	}, []);
	useEffect(() => {
		document.documentElement.classList.toggle("dark", mode === "dark");
		try {
			localStorage.setItem("gb-theme", mode);
		} catch {}
		document.querySelector("meta[name=\"theme-color\"]")?.setAttribute("content", mode === "dark" ? "#09090a" : "#f4f5f7");
	}, [mode]);
	return /* @__PURE__ */ jsxs(Fragment$1, { children: [
		/* @__PURE__ */ jsx(SmoothScroll, {}),
		/* @__PURE__ */ jsx(Outlet, {}),
		/* @__PURE__ */ jsx(Toaster, {
			position: "top-center",
			toastOptions: {
				style: {
					background: "var(--card)",
					color: "var(--fg)",
					border: "1px solid var(--line)",
					borderRadius: "16px",
					fontSize: "14px",
					fontWeight: 600
				},
				success: { iconTheme: {
					primary: "var(--teal)",
					secondary: "var(--card)"
				} },
				error: { iconTheme: {
					primary: "var(--rose)",
					secondary: "var(--card)"
				} }
			}
		})
	] });
}
// src/lib/utils.js
var cn = clsx;
// src/components/motion/GridTrail.jsx
/**
* The cursor-trail grid from the reference video.
* Static grid lines are plain CSS (.grid-lines); a canvas on top lights up the cells the
* pointer passes over and lets them fade out. The rAF loop sleeps when nothing is lit.
*/
function GridTrail({ cell = 44, className }) {
	const wrap = useRef(null);
	const canvas = useRef(null);
	useEffect(() => {
		if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
		const el = wrap.current;
		const cv = canvas.current;
		const ctx = cv.getContext("2d");
		const cells = /* @__PURE__ */ new Map();
		const FADE_MS = 1100;
		let raf = 0, w = 0, h = 0, last = null, prev = 0, accent = "255 90 31";
		const readAccent = () => {
			const hex = getComputedStyle(document.documentElement).getPropertyValue("--accent").trim().replace("#", "");
			if (hex.length === 6) accent = [
				0,
				2,
				4
			].map((i) => parseInt(hex.slice(i, i + 2), 16)).join(" ");
		};
		readAccent();
		const mo = new MutationObserver(readAccent);
		mo.observe(document.documentElement, {
			attributes: true,
			attributeFilter: ["class"]
		});
		const resize = () => {
			const r = el.getBoundingClientRect();
			const dpr = Math.min(window.devicePixelRatio || 1, 2);
			w = r.width;
			h = r.height;
			cv.width = w * dpr;
			cv.height = h * dpr;
			ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
		};
		const ro = new ResizeObserver(resize);
		ro.observe(el);
		resize();
		const light = (cx, cy, a = 1) => {
			if (cx < 0 || cy < 0 || cx * cell > w || cy * cell > h) return;
			const k = `${cx},${cy}`;
			const cur = cells.get(k);
			cells.set(k, {
				cx,
				cy,
				a: Math.max(cur?.a ?? 0, a)
			});
		};
		const line = (x0, y0, x1, y1) => {
			const dx = Math.abs(x1 - x0), dy = Math.abs(y1 - y0);
			const sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
			let err = dx - dy;
			for (;;) {
				light(x0, y0);
				if (x0 === x1 && y0 === y1) break;
				const e2 = 2 * err;
				if (e2 > -dy) {
					err -= dy;
					x0 += sx;
				}
				if (e2 < dx) {
					err += dx;
					y0 += sy;
				}
			}
		};
		const draw = (now) => {
			const dt = prev ? now - prev : 16;
			prev = now;
			ctx.clearRect(0, 0, w, h);
			for (const [k, c] of cells) {
				c.a -= dt / FADE_MS;
				if (c.a <= 0) {
					cells.delete(k);
					continue;
				}
				const x = c.cx * cell, y = c.cy * cell;
				ctx.fillStyle = `rgb(${accent} / ${c.a * .13})`;
				ctx.fillRect(x + .5, y + .5, cell - 1, cell - 1);
				ctx.strokeStyle = `rgb(${accent} / ${c.a * .6})`;
				ctx.lineWidth = 1;
				ctx.strokeRect(x + .5, y + .5, cell - 1, cell - 1);
			}
			if (cells.size) raf = requestAnimationFrame(draw);
			else {
				raf = 0;
				prev = 0;
			}
		};
		const onMove = (e) => {
			const r = el.getBoundingClientRect();
			if (!(e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom)) {
				last = null;
				return;
			}
			const cx = Math.floor((e.clientX - r.left) / cell);
			const cy = Math.floor((e.clientY - r.top) / cell);
			if (last) line(last.cx, last.cy, cx, cy);
			else light(cx, cy);
			if (Math.random() < .45) light(cx + (Math.random() < .5 ? -1 : 1), cy, .45);
			last = {
				cx,
				cy
			};
			if (!raf) raf = requestAnimationFrame(draw);
		};
		window.addEventListener("pointermove", onMove, { passive: true });
		return () => {
			window.removeEventListener("pointermove", onMove);
			cancelAnimationFrame(raf);
			ro.disconnect();
			mo.disconnect();
		};
	}, [cell]);
	return /* @__PURE__ */ jsxs("div", {
		ref: wrap,
		"aria-hidden": true,
		className: cn("pointer-events-none absolute inset-0", className),
		style: {
			"--cell": `${cell}px`,
			maskImage: "radial-gradient(ellipse 75% 85% at 50% 45%, #000 35%, transparent 100%)"
		},
		children: [/* @__PURE__ */ jsx("div", {
			className: "grid-lines absolute inset-0",
			style: { maskImage: "none" }
		}), /* @__PURE__ */ jsx("canvas", {
			ref: canvas,
			className: "absolute inset-0 h-full w-full"
		})]
	});
}
// src/components/motion/ScrollHeading.jsx
var Words = ({ text }) => text.split(" ").map((w, i, all) => /* @__PURE__ */ jsxs(Fragment, { children: [/* @__PURE__ */ jsx("span", {
	"data-w": true,
	className: "inline-block will-change-transform",
	children: w
}), i < all.length - 1 && " "] }, i));
/**
* Two-tone heading (muted first line, strong second line) whose words fill in while you scroll,
* like the section titles in the reference video.
*/
function ScrollHeading({ top, bottom, tag: Tag = "h2", className }) {
	const ref = useRef(null);
	useLayoutEffect(() => {
		if (prefersReducedMotion()) return;
		const ctx = gsap.context(() => {
			gsap.fromTo("[data-w]", {
				opacity: .1,
				y: 18
			}, {
				opacity: 1,
				y: 0,
				ease: "none",
				stagger: .09,
				scrollTrigger: {
					trigger: ref.current,
					start: "top 90%",
					end: "top 48%",
					scrub: .6
				}
			});
		}, ref);
		return () => ctx.revert();
	}, []);
	return /* @__PURE__ */ jsxs(Tag, {
		ref,
		className: cn("display text-center text-4xl font-bold sm:text-5xl lg:text-6xl", className),
		children: [
			/* @__PURE__ */ jsx("span", {
				className: "block text-muted",
				children: /* @__PURE__ */ jsx(Words, { text: top })
			}),
			" ",
			/* @__PURE__ */ jsx("span", {
				className: "block text-fg",
				children: /* @__PURE__ */ jsx(Words, { text: bottom })
			})
		]
	});
}
// src/components/ui/Button.jsx
var MotionLink = motion.create(Link);
var base = "inline-flex items-center justify-center gap-2 rounded-full font-semibold whitespace-nowrap transition-colors select-none disabled:pointer-events-none disabled:opacity-50";
var variants = {
	primary: "bg-accent text-accent-ink hover:brightness-110",
	dark: "bg-fg text-bg hover:opacity-90",
	outline: "border border-line bg-card/60 text-fg hover:bg-card2",
	ghost: "text-fg hover:bg-card2",
	glass: "border border-white/35 bg-white/15 text-white backdrop-blur hover:bg-white/25",
	danger: "bg-rose/15 text-rose hover:bg-rose/25"
};
var sizes = {
	sm: "h-9 px-4 text-sm",
	md: "h-11 px-6 text-sm",
	lg: "h-13 px-8 text-base",
	icon: "size-10"
};
function Button({ variant = "primary", size = "md", loading, to, className, children, ...rest }) {
	const cls = cn(base, variants[variant], sizes[size], className);
	const tap = {
		whileTap: { scale: .96 },
		whileHover: { y: -1 }
	};
	if (to) return /* @__PURE__ */ jsx(MotionLink, {
		to,
		className: cls,
		...tap,
		...rest,
		children
	});
	return /* @__PURE__ */ jsxs(motion.button, {
		className: cls,
		disabled: loading || rest.disabled,
		...tap,
		...rest,
		children: [loading && /* @__PURE__ */ jsx(LoaderCircle, { className: "size-4 animate-spin" }), children]
	});
}
// src/components/ui/Logo.jsx
function Logo({ className, light }) {
	return /* @__PURE__ */ jsxs(Link, {
		to: "/",
		className: cn("inline-flex items-center gap-2 font-display text-xl font-extrabold tracking-tight", light ? "text-white" : "text-fg", className),
		children: [/* @__PURE__ */ jsx("span", {
			className: "grid size-8 place-items-center rounded-xl bg-accent text-accent-ink",
			children: /* @__PURE__ */ jsx(Dumbbell, {
				className: "size-4.5",
				strokeWidth: 2.6
			})
		}), "GymBuddy"]
	});
}
// src/components/ui/ThemeToggle.jsx
function ThemeToggle({ className }) {
	const dispatch = useDispatch();
	return /* @__PURE__ */ jsxs("button", {
		onClick: () => dispatch(toggleTheme()),
		"aria-label": "Toggle light or dark theme",
		className: cn("grid size-10 place-items-center rounded-full border border-line bg-card/70 text-fg backdrop-blur transition hover:bg-card2", className),
		children: [/* @__PURE__ */ jsx(Sun, { className: "hidden size-4.5 dark:block" }), /* @__PURE__ */ jsx(Moon, { className: "size-4.5 dark:hidden" })]
	});
}
// src/components/marketing/FaqSection.jsx
/** Native <details> accordion: every answer is in the HTML (crawlers and AI assistants read it), no JavaScript needed. */
function FaqSection({ items, heading = "Frequently asked questions" }) {
	return /* @__PURE__ */ jsx("section", {
		id: "faq",
		"aria-labelledby": "faq-heading",
		className: "relative px-5 pb-24 pt-6",
		children: /* @__PURE__ */ jsxs("div", {
			className: "mx-auto max-w-3xl",
			children: [/* @__PURE__ */ jsx("h2", {
				id: "faq-heading",
				className: "display mb-8 text-center text-3xl font-bold sm:text-4xl",
				children: heading
			}), /* @__PURE__ */ jsx("div", {
				className: "space-y-3",
				children: items.map(({ q, a }) => /* @__PURE__ */ jsxs("details", {
					className: "group rounded-2xl border border-line bg-card px-5 py-4 transition open:shadow-soft",
					children: [/* @__PURE__ */ jsxs("summary", {
						className: "flex cursor-pointer list-none items-center justify-between gap-4 font-bold [&::-webkit-details-marker]:hidden",
						children: [/* @__PURE__ */ jsx("h3", {
							className: "text-base font-bold",
							children: q
						}), /* @__PURE__ */ jsx(ChevronDown, {
							className: "size-5 shrink-0 text-muted transition-transform group-open:rotate-180",
							"aria-hidden": true
						})]
					}), /* @__PURE__ */ jsx("p", {
						className: "mt-3 leading-relaxed text-muted",
						children: a
					})]
				}, q))
			})]
		})
	});
}
// src/components/marketing/SiteFooter.jsx
var linkCls = "transition hover:text-accent";
function SiteFooter() {
	return /* @__PURE__ */ jsxs("footer", {
		className: "border-t border-line px-5 py-10 text-sm text-muted",
		children: [/* @__PURE__ */ jsxs("div", {
			className: "mx-auto flex max-w-5xl flex-col gap-8 sm:flex-row sm:justify-between",
			children: [
				/* @__PURE__ */ jsxs("div", {
					className: "max-w-xs",
					children: [/* @__PURE__ */ jsx(Logo, {}), /* @__PURE__ */ jsx("p", {
						className: "mt-3",
						children: "Find a gym partner near you. Match by goal, experience and workout style."
					})]
				}),
				/* @__PURE__ */ jsxs("nav", {
					"aria-label": "Gym partners by city",
					children: [/* @__PURE__ */ jsx("h3", {
						className: "mb-3 font-bold text-fg",
						children: "Gym partners by city"
					}), /* @__PURE__ */ jsx("ul", {
						className: "space-y-2",
						children: SEO_CITIES.map((c) => /* @__PURE__ */ jsx("li", { children: /* @__PURE__ */ jsxs(Link, {
							className: linkCls,
							to: `/gym-buddy/${c.slug}`,
							children: ["Gym partner in ", c.name]
						}) }, c.slug))
					})]
				}),
				/* @__PURE__ */ jsxs("nav", {
					"aria-label": "Account",
					children: [/* @__PURE__ */ jsx("h3", {
						className: "mb-3 font-bold text-fg",
						children: "GymBuddy"
					}), /* @__PURE__ */ jsxs("ul", {
						className: "space-y-2",
						children: [/* @__PURE__ */ jsx("li", { children: /* @__PURE__ */ jsx(Link, {
							className: linkCls,
							to: "/register",
							children: "Create an account"
						}) }), /* @__PURE__ */ jsx("li", { children: /* @__PURE__ */ jsx(Link, {
							className: linkCls,
							to: "/login",
							children: "Log in"
						}) })]
					})]
				})
			]
		}), /* @__PURE__ */ jsx("p", {
			className: "mx-auto mt-8 max-w-5xl border-t border-line pt-6 text-center",
			children: "© 2026 GymBuddy. Train safe, meet in public gyms."
		})]
	});
}
// src/pages/Landing.jsx
var HeroLine = ({ children, className }) => /* @__PURE__ */ jsx("span", {
	className: cn("block overflow-hidden pb-[0.14em]", className),
	children: children.split(" ").map((w, i, all) => /* @__PURE__ */ jsxs(Fragment, { children: [/* @__PURE__ */ jsx("span", {
		"data-hero-word": true,
		className: "inline-block",
		children: w
	}), i < all.length - 1 && " "] }, i))
});
function Navbar({ sections = true }) {
	const [scrolled, setScrolled] = useState(false);
	const authed = useSelector((s) => s.auth.status === "authenticated");
	useEffect(() => {
		const on = () => setScrolled(window.scrollY > 60);
		on();
		window.addEventListener("scroll", on, { passive: true });
		return () => window.removeEventListener("scroll", on);
	}, []);
	return /* @__PURE__ */ jsx("header", {
		className: cn("fixed inset-x-0 top-0 z-50 transition-all duration-300", scrolled ? "border-b border-line bg-bg/75 backdrop-blur-xl" : "bg-transparent"),
		children: /* @__PURE__ */ jsxs("div", {
			className: "mx-auto flex h-16 max-w-6xl items-center justify-between px-5",
			children: [
				/* @__PURE__ */ jsx(Logo, { light: !scrolled }),
				/* @__PURE__ */ jsxs("nav", {
					hidden: !sections,
					className: cn("hidden items-center gap-8 text-sm font-semibold md:flex", scrolled ? "text-muted" : "text-white/85", !sections && "!hidden"),
					children: [/* @__PURE__ */ jsx("button", {
						onClick: () => scrollToId("how"),
						className: "transition hover:text-accent",
						children: "How it works"
					}), /* @__PURE__ */ jsx("button", {
						onClick: () => scrollToId("features"),
						className: "transition hover:text-accent",
						children: "Features"
					})]
				}),
				/* @__PURE__ */ jsxs("div", {
					className: "flex items-center gap-2",
					children: [/* @__PURE__ */ jsx(ThemeToggle, {}), authed ? /* @__PURE__ */ jsx(Button, {
						to: "/discover",
						size: "sm",
						variant: "dark",
						children: "Open app"
					}) : /* @__PURE__ */ jsxs(Fragment$1, { children: [/* @__PURE__ */ jsx(Button, {
						to: "/login",
						size: "sm",
						variant: scrolled ? "ghost" : "glass",
						className: "hidden sm:inline-flex",
						children: "Log in"
					}), /* @__PURE__ */ jsx(Button, {
						to: "/register",
						size: "sm",
						children: "Sign up"
					})] })]
				})
			]
		})
	});
}
var Pill = ({ initial, name, note, dark, className }) => /* @__PURE__ */ jsx("div", {
	"data-pill-wrap": true,
	className: cn("absolute", className),
	children: /* @__PURE__ */ jsx("div", {
		"data-pill": true,
		children: /* @__PURE__ */ jsxs("div", {
			"data-float": true,
			className: cn("flex items-center gap-2 rounded-full py-1.5 pl-1.5 pr-4 text-sm shadow-xl", dark ? "bg-black text-white" : "bg-white text-black"),
			children: [
				/* @__PURE__ */ jsx("span", {
					className: cn("grid size-8 place-items-center rounded-full text-xs font-bold", dark ? "bg-accent text-accent-ink" : "bg-black text-white"),
					children: initial
				}),
				/* @__PURE__ */ jsx("span", {
					className: "font-bold",
					children: name
				}),
				/* @__PURE__ */ jsx("span", {
					className: "opacity-60",
					children: note
				})
			]
		})
	})
});
var STEPS = [
	{
		n: "01",
		icon: UserRound,
		title: "Build your gym profile",
		text: "Goal, experience, workout style and your location. Your gym name stays hidden until you choose to show it.",
		tone: "bg-lilac"
	},
	{
		n: "02",
		icon: Flame,
		title: "Swipe through people nearby",
		text: "Only people whose preferences fit yours (and who fit theirs) show up, closest and most compatible first.",
		tone: "bg-butter"
	},
	{
		n: "03",
		icon: MessageCircle,
		title: "Accept, chat, train",
		text: "Send a request. When they accept, the chat opens and you can fix the time and the lift.",
		tone: "bg-peach"
	}
];
var SwipeMock = () => /* @__PURE__ */ jsxs("div", {
	className: "relative mx-auto h-64 w-48",
	children: [
		[
			2,
			1,
			0
		].map((i) => /* @__PURE__ */ jsx("div", {
			className: "absolute inset-0 rounded-3xl border border-line shadow-soft",
			style: {
				transform: `translateY(${i * 14}px) scale(${1 - i * .06}) rotate(${i === 1 ? -4 : i === 2 ? 5 : 0}deg)`,
				background: i === 0 ? "linear-gradient(160deg,#ff6a2b,#7a1d00)" : "var(--card)",
				zIndex: 3 - i
			},
			children: i === 0 && /* @__PURE__ */ jsxs("div", {
				className: "flex h-full flex-col justify-end p-4 text-white",
				children: [
					/* @__PURE__ */ jsx("span", {
						className: "mb-2 w-fit rounded-full bg-white/20 px-2.5 py-1 text-[11px] font-bold backdrop-blur",
						children: "92% match"
					}),
					/* @__PURE__ */ jsx("p", {
						className: "display-tight text-xl font-extrabold",
						children: "Riya, 24"
					}),
					/* @__PURE__ */ jsxs("p", {
						className: "flex items-center gap-1 text-xs opacity-85",
						children: [/* @__PURE__ */ jsx(MapPin, { className: "size-3" }), "0.8 km · Strength"]
					})
				]
			})
		}, i)),
		/* @__PURE__ */ jsx("span", {
			className: "absolute -bottom-9 -left-4 z-10 grid size-12 place-items-center rounded-full bg-card shadow-soft",
			children: /* @__PURE__ */ jsx(X, { className: "size-5 text-rose" })
		}),
		/* @__PURE__ */ jsx("span", {
			className: "absolute -bottom-9 -right-4 z-10 grid size-12 place-items-center rounded-full bg-accent text-accent-ink shadow-soft",
			children: /* @__PURE__ */ jsx(Dumbbell, { className: "size-5" })
		})
	]
});
var ChatMock = () => /* @__PURE__ */ jsxs("div", {
	className: "mx-auto w-64 space-y-2.5 text-sm",
	children: [
		/* @__PURE__ */ jsx("p", {
			className: "w-fit max-w-[80%] rounded-2xl rounded-bl-md bg-card px-4 py-2.5 shadow-soft",
			children: "Chest day at 6?"
		}),
		/* @__PURE__ */ jsx("p", {
			className: "ml-auto w-fit max-w-[80%] rounded-2xl rounded-br-md bg-accent px-4 py-2.5 text-accent-ink",
			children: "Yes. I'll spot your bench."
		}),
		/* @__PURE__ */ jsx("p", {
			className: "w-fit max-w-[80%] rounded-2xl rounded-bl-md bg-card px-4 py-2.5 shadow-soft",
			children: "Deal. Bring chalk."
		}),
		/* @__PURE__ */ jsxs("p", {
			className: "flex items-center justify-end gap-1 pr-1 text-xs text-muted",
			children: [
				/* @__PURE__ */ jsx(Check, { className: "size-3.5 text-teal" }),
				/* @__PURE__ */ jsx(Check, { className: "-ml-2.5 size-3.5 text-teal" }),
				"Read"
			]
		})
	]
});
var SafetyMock = () => /* @__PURE__ */ jsx("div", {
	className: "mx-auto w-64 space-y-3",
	children: [
		["Show my gym name", false],
		["Block anyone, any time", true],
		["Report in two taps", true]
	].map(([t, on]) => /* @__PURE__ */ jsxs("div", {
		className: "flex items-center justify-between rounded-2xl bg-card px-4 py-3 text-sm font-semibold shadow-soft",
		children: [t, /* @__PURE__ */ jsx("span", {
			className: cn("relative h-6 w-10 rounded-full", on ? "bg-teal" : "bg-card2"),
			children: /* @__PURE__ */ jsx("span", { className: cn("absolute top-0.5 size-5 rounded-full bg-white shadow", on ? "left-[18px]" : "left-0.5") })
		})]
	}, t))
});
var FEATURES$1 = [
	{
		icon: Flame,
		title: "Swipe through people nearby",
		text: "Everyone close to you who fits both sides' preferences, ranked by compatibility and distance. Swipe right to send a request, left to skip.",
		visual: /* @__PURE__ */ jsx(SwipeMock, {}),
		tone: "bg-peach"
	},
	{
		icon: MessageCircle,
		title: "Chat the moment they accept",
		text: "Live messages with sent, delivered and read ticks. Agree on the time, the gym and who brings the chalk.",
		visual: /* @__PURE__ */ jsx(ChatMock, {}),
		tone: "bg-lilac"
	},
	{
		icon: ShieldCheck,
		title: "You decide what others see",
		text: "Your gym name is private until you turn it on. Block or report anyone and they disappear from your suggestions.",
		visual: /* @__PURE__ */ jsx(SafetyMock, {}),
		tone: "bg-mint"
	}
];
function Landing() {
	const root = useRef(null);
	useLayoutEffect(() => {
		if (prefersReducedMotion()) return;
		const ctx = gsap.context(() => {
			const rootEl = document.getElementById("root");
			const wasPrerendered = Boolean(rootEl?.dataset.prerendered);
			if (rootEl) delete rootEl.dataset.prerendered;
			if (!wasPrerendered) gsap.timeline({ defaults: { ease: "power4.out" } }).from("[data-hero-word]", {
				yPercent: 115,
				duration: 1.1,
				stagger: .08
			}).from("[data-hero-fade]", {
				opacity: 0,
				y: 22,
				duration: .8,
				stagger: .1
			}, "-=0.7").from("[data-pill]", {
				opacity: 0,
				scale: .8,
				y: 40,
				duration: .9,
				stagger: .15,
				ease: "back.out(1.5)"
			}, "-=0.6");
			const hero = {
				trigger: "#hero",
				start: "top top",
				end: "bottom 25%",
				scrub: true
			};
			gsap.to("[data-hero-content]", {
				yPercent: -16,
				opacity: 0,
				ease: "none",
				scrollTrigger: hero
			});
			gsap.utils.toArray("[data-pill-wrap]").forEach((el, i) => gsap.to(el, {
				y: -140 - i * 70,
				ease: "none",
				scrollTrigger: hero
			}));
			gsap.to("[data-arc]", {
				yPercent: -25,
				ease: "none",
				scrollTrigger: hero
			});
			gsap.utils.toArray("[data-float]").forEach((el, i) => gsap.to(el, {
				y: 10,
				duration: 2 + i * .4,
				yoyo: true,
				repeat: -1,
				ease: "sine.inOut"
			}));
			const movers = gsap.utils.toArray("[data-pill]").map((el) => gsap.quickTo(el, "x", {
				duration: .9,
				ease: "power3.out"
			}));
			const onMove = (e) => {
				const nx = e.clientX / window.innerWidth - .5;
				movers.forEach((to, i) => to(nx * (i % 2 ? -50 : 40)));
			};
			window.addEventListener("pointermove", onMove, { passive: true });
			gsap.set("[data-step]", {
				opacity: 0,
				y: 70
			});
			ScrollTrigger.batch("[data-step]", {
				start: "top 88%",
				once: true,
				onEnter: (els) => gsap.to(els, {
					opacity: 1,
					y: 0,
					duration: 1,
					stagger: .14,
					ease: "power3.out"
				})
			});
			const cards = gsap.utils.toArray("[data-feature]");
			cards.forEach((card, i) => {
				if (i === cards.length - 1) return;
				gsap.to(card, {
					scale: .93,
					opacity: .55,
					ease: "none",
					transformOrigin: "50% 0%",
					scrollTrigger: {
						trigger: cards[i + 1],
						start: "top 80%",
						end: "top 22%",
						scrub: true
					}
				});
			});
			gsap.from("[data-cta]", {
				opacity: 0,
				y: 50,
				duration: 1,
				stagger: .12,
				ease: "power3.out",
				scrollTrigger: {
					trigger: "#cta",
					start: "top 70%",
					once: true
				}
			});
			return () => window.removeEventListener("pointermove", onMove);
		}, root);
		return () => ctx.revert();
	}, []);
	return /* @__PURE__ */ jsxs("div", {
		ref: root,
		children: [
			/* @__PURE__ */ jsx(Navbar, {}),
			/* @__PURE__ */ jsxs("main", { children: [
				/* @__PURE__ */ jsxs("section", {
					id: "hero",
					className: "relative flex min-h-svh flex-col items-center overflow-hidden px-5 pt-32 text-center text-white",
					style: { background: "linear-gradient(180deg, var(--hero-top) 0%, var(--hero-mid) 52%, var(--bg) 100%)" },
					children: [
						/* @__PURE__ */ jsxs("div", {
							"data-hero-content": true,
							className: "relative z-10 flex flex-col items-center",
							children: [
								/* @__PURE__ */ jsxs("h1", {
									className: "display text-[clamp(2.9rem,8.5vw,6.8rem)]",
									children: [
										/* @__PURE__ */ jsx(HeroLine, {
											className: "font-light",
											children: "Lift heavier."
										}),
										" ",
										/* @__PURE__ */ jsx(HeroLine, {
											className: "font-black",
											children: "Find your buddy."
										})
									]
								}),
								/* @__PURE__ */ jsx("p", {
									"data-hero-fade": true,
									className: "mt-6 max-w-xl text-base text-white/90 sm:text-lg",
									children: "GymBuddy shows you lifters nearby who share your goals, experience and workout style. Swipe to send a request, chat once they accept."
								}),
								/* @__PURE__ */ jsxs("div", {
									"data-hero-fade": true,
									className: "mt-8 flex flex-wrap justify-center gap-3",
									children: [/* @__PURE__ */ jsxs(Button, {
										to: "/register",
										size: "lg",
										variant: "dark",
										children: ["Start matching", /* @__PURE__ */ jsx(ArrowRight, { className: "size-4.5" })]
									}), /* @__PURE__ */ jsx(Button, {
										to: "/login",
										size: "lg",
										variant: "glass",
										children: "I have an account"
									})]
								}),
								/* @__PURE__ */ jsx("ul", {
									"data-hero-fade": true,
									className: "mt-10 flex max-w-lg flex-wrap justify-center gap-2 text-xs font-semibold text-white/85",
									children: [
										"Weight training",
										"CrossFit",
										"Calisthenics",
										"Cardio",
										"Yoga"
									].map((t) => /* @__PURE__ */ jsx("li", {
										className: "rounded-full border border-white/30 px-3 py-1.5 backdrop-blur-sm",
										children: t
									}, t))
								})
							]
						}),
						/* @__PURE__ */ jsx("div", {
							"data-arc": true,
							className: "dot-arc absolute inset-x-0 bottom-0 h-[44%] text-white opacity-60"
						}),
						/* @__PURE__ */ jsx(Pill, {
							initial: "R",
							name: "Riya",
							note: "0.8 km away",
							dark: true,
							className: "bottom-[16%] left-[8%] sm:left-[22%]"
						}),
						/* @__PURE__ */ jsx(Pill, {
							initial: "A",
							name: "Aman",
							note: "Leg day, 6 pm",
							className: "bottom-[8%] right-[6%] sm:right-[14%]"
						}),
						/* @__PURE__ */ jsx(Pill, {
							initial: "K",
							name: "Kabir",
							note: "Same gym",
							className: "bottom-[28%] right-[12%] hidden opacity-60 md:block"
						})
					]
				}),
				/* @__PURE__ */ jsxs("section", {
					id: "how",
					className: "relative px-5 pb-28 pt-20",
					children: [/* @__PURE__ */ jsx(GridTrail, {}), /* @__PURE__ */ jsxs("div", {
						className: "relative mx-auto max-w-5xl",
						children: [/* @__PURE__ */ jsxs("div", {
							className: "mb-14 text-center",
							children: [/* @__PURE__ */ jsx("span", {
								className: "mb-5 inline-block rounded-full border border-line bg-card px-3 py-1 text-xs font-semibold",
								children: "How it works"
							}), /* @__PURE__ */ jsx(ScrollHeading, {
								top: "From training alone",
								bottom: "to training together"
							})]
						}), /* @__PURE__ */ jsx("div", {
							className: "grid gap-4 md:grid-cols-3",
							children: STEPS.map(({ n, icon: Icon, title, text, tone }) => /* @__PURE__ */ jsxs(motion.article, {
								"data-step": true,
								whileHover: { y: -8 },
								transition: {
									type: "spring",
									stiffness: 300,
									damping: 20
								},
								className: cn("group relative flex min-h-80 flex-col rounded-3xl p-6", tone),
								children: [
									/* @__PURE__ */ jsx("span", {
										className: "grid size-8 place-items-center rounded-full bg-card text-xs font-bold",
										children: n
									}),
									/* @__PURE__ */ jsx("div", {
										className: "grid flex-1 place-items-center",
										children: /* @__PURE__ */ jsx("span", {
											className: "grid size-16 place-items-center rounded-2xl bg-card shadow-soft transition-transform duration-500 group-hover:rotate-[8deg] group-hover:scale-110",
											children: /* @__PURE__ */ jsx(Icon, { className: "size-7" })
										})
									}),
									/* @__PURE__ */ jsx("h3", {
										className: "display-tight text-lg font-bold",
										children: title
									}),
									/* @__PURE__ */ jsx("p", {
										className: "mt-1.5 text-sm leading-relaxed text-muted",
										children: text
									})
								]
							}, n))
						})]
					})]
				}),
				/* @__PURE__ */ jsxs("section", {
					id: "features",
					className: "relative px-5 pb-32 pt-10",
					children: [/* @__PURE__ */ jsx(GridTrail, {}), /* @__PURE__ */ jsxs("div", {
						className: "relative mx-auto max-w-5xl",
						children: [/* @__PURE__ */ jsxs("div", {
							className: "mb-14 text-center",
							children: [/* @__PURE__ */ jsx("span", {
								className: "mb-5 inline-block rounded-full border border-line bg-card px-3 py-1 text-xs font-semibold",
								children: "Core features"
							}), /* @__PURE__ */ jsx(ScrollHeading, {
								top: "Built for the way",
								bottom: "people actually train"
							})]
						}), /* @__PURE__ */ jsx("div", {
							className: "space-y-6",
							children: FEATURES$1.map(({ icon: Icon, title, text, visual, tone }, i) => /* @__PURE__ */ jsxs("article", {
								"data-feature": true,
								style: { top: 88 + i * 14 },
								className: "sticky grid overflow-hidden rounded-3xl border border-line bg-card shadow-soft md:grid-cols-2",
								children: [/* @__PURE__ */ jsx("div", {
									className: cn("grid min-h-80 place-items-center p-8", tone),
									children: visual
								}), /* @__PURE__ */ jsxs("div", {
									className: "flex flex-col justify-center p-8 md:p-12",
									children: [
										/* @__PURE__ */ jsx("span", {
											className: "mb-4 grid size-11 place-items-center rounded-2xl bg-accent/12 text-accent",
											children: /* @__PURE__ */ jsx(Icon, { className: "size-5.5" })
										}),
										/* @__PURE__ */ jsx("h3", {
											className: "display-tight text-2xl font-bold sm:text-3xl",
											children: title
										}),
										/* @__PURE__ */ jsx("p", {
											className: "mt-3 max-w-sm leading-relaxed text-muted",
											children: text
										})
									]
								})]
							}, title))
						})]
					})]
				}),
				/* @__PURE__ */ jsx(FaqSection, { items: FAQ }),
				/* @__PURE__ */ jsxs("section", {
					id: "cta",
					className: "relative overflow-hidden px-5 py-32 text-center",
					children: [/* @__PURE__ */ jsx(GridTrail, {}), /* @__PURE__ */ jsxs("div", {
						className: "relative mx-auto max-w-3xl",
						children: [
							/* @__PURE__ */ jsx("span", {
								"data-cta": true,
								className: "mx-auto mb-6 grid size-14 place-items-center rounded-2xl bg-accent text-accent-ink",
								children: /* @__PURE__ */ jsx(Dumbbell, { className: "size-7" })
							}),
							/* @__PURE__ */ jsxs("h2", {
								"data-cta": true,
								className: "display text-4xl font-black sm:text-6xl",
								children: [
									"Someone near you is",
									/* @__PURE__ */ jsx("br", {}),
									"skipping leg day alone."
								]
							}),
							/* @__PURE__ */ jsx("p", {
								"data-cta": true,
								className: "mx-auto mt-5 max-w-md text-muted",
								children: "Make a profile in two minutes and see who trains close to you."
							}),
							/* @__PURE__ */ jsx("div", {
								"data-cta": true,
								className: "mt-8 flex justify-center gap-3",
								children: /* @__PURE__ */ jsxs(Button, {
									to: "/register",
									size: "lg",
									children: ["Create your profile", /* @__PURE__ */ jsx(ArrowRight, { className: "size-4.5" })]
								})
							})
						]
					})]
				})
			] }),
			/* @__PURE__ */ jsx(SiteFooter, {})
		]
	});
}
// src/lib/constants.js
var GOALS = [
	{
		value: "weight-loss",
		label: "Weight loss"
	},
	{
		value: "weight-gain",
		label: "Weight gain"
	},
	{
		value: "muscle-gain",
		label: "Muscle gain"
	},
	{
		value: "strength",
		label: "Strength"
	},
	{
		value: "general-fitness",
		label: "General fitness"
	},
	{
		value: "endurance",
		label: "Endurance"
	}
];
var EXPERIENCE = [
	{
		value: "beginner",
		label: "Beginner"
	},
	{
		value: "intermediate",
		label: "Intermediate"
	},
	{
		value: "advanced",
		label: "Advanced"
	}
];
var WORKOUTS = [
	{
		value: "weight-training",
		label: "Weight training"
	},
	{
		value: "cardio",
		label: "Cardio"
	},
	{
		value: "crossfit",
		label: "CrossFit"
	},
	{
		value: "calisthenics",
		label: "Calisthenics"
	},
	{
		value: "yoga",
		label: "Yoga"
	},
	{
		value: "functional-training",
		label: "Functional"
	}
];
// src/pages/RouteError.jsx
function RouteError({ notFound }) {
	const err = useRouteError?.();
	const is404 = notFound || err?.status === 404;
	return /* @__PURE__ */ jsx("div", {
		className: "grid min-h-svh place-items-center px-6 text-center",
		children: /* @__PURE__ */ jsxs("div", { children: [
			/* @__PURE__ */ jsx("p", {
				className: "display text-8xl font-extrabold text-accent",
				children: is404 ? "404" : "Oops"
			}),
			/* @__PURE__ */ jsx("h1", {
				className: "display-tight mt-3 text-2xl font-bold",
				children: is404 ? "That page skipped leg day." : "Something broke on our side."
			}),
			/* @__PURE__ */ jsx("p", {
				className: "mx-auto mt-2 max-w-sm text-sm text-muted",
				children: is404 ? "The link may be wrong or the page was moved." : err?.message || "Try reloading the page."
			}),
			/* @__PURE__ */ jsx(Button, {
				to: "/",
				className: "mt-6",
				children: "Back to home"
			})
		] })
	});
}
// src/pages/CityLanding.jsx
var Chips = ({ title, items }) => /* @__PURE__ */ jsxs("div", { children: [/* @__PURE__ */ jsx("h3", {
	className: "mb-3 font-bold",
	children: title
}), /* @__PURE__ */ jsx("ul", {
	className: "flex flex-wrap gap-2",
	children: items.map((i) => /* @__PURE__ */ jsx("li", {
		className: "rounded-full border border-line bg-card px-3.5 py-1.5 text-sm font-medium",
		children: i.label
	}, i.value))
})] });
/** /gym-buddy/:city. Prerendered at build time so search engines and AI assistants can read it without running JavaScript. */
function CityLanding() {
	const { city: slug } = useParams();
	const city = getCity(slug);
	if (!city) return /* @__PURE__ */ jsx(RouteError, { notFound: true });
	const neighbours = city.neighbours.map(getCity).filter(Boolean);
	const faq = [...cityFaq(city), ...FAQ.slice(1, 3)];
	return /* @__PURE__ */ jsxs("div", { children: [
		/* @__PURE__ */ jsx(Navbar, { sections: false }),
		/* @__PURE__ */ jsxs("main", { children: [
			/* @__PURE__ */ jsx("section", {
				className: "relative overflow-hidden px-5 pb-24 pt-36 text-center text-white",
				style: { background: "linear-gradient(180deg, var(--hero-top) 0%, var(--hero-mid) 55%, var(--bg) 100%)" },
				children: /* @__PURE__ */ jsxs("div", {
					className: "relative mx-auto max-w-3xl",
					children: [
						/* @__PURE__ */ jsxs("p", {
							className: "mx-auto mb-5 flex w-fit items-center gap-1.5 rounded-full border border-white/30 px-3.5 py-1.5 text-xs font-semibold backdrop-blur-sm",
							children: [
								/* @__PURE__ */ jsx(MapPin, { className: "size-3.5" }),
								city.name,
								", ",
								city.state
							]
						}),
						/* @__PURE__ */ jsxs("h1", {
							className: "display text-[clamp(2.4rem,7vw,5rem)] font-black",
							children: ["Find a gym partner in ", city.name]
						}),
						/* @__PURE__ */ jsx("p", {
							className: "mx-auto mt-6 max-w-xl text-base text-white/90 sm:text-lg",
							children: city.blurb
						}),
						/* @__PURE__ */ jsxs("div", {
							className: "mt-8 flex flex-wrap justify-center gap-3",
							children: [/* @__PURE__ */ jsxs(Button, {
								to: "/register",
								size: "lg",
								variant: "dark",
								children: ["Start matching", /* @__PURE__ */ jsx(ArrowRight, { className: "size-4.5" })]
							}), /* @__PURE__ */ jsx(Button, {
								to: "/login",
								size: "lg",
								variant: "glass",
								children: "I have an account"
							})]
						})
					]
				})
			}),
			/* @__PURE__ */ jsx("section", {
				className: "px-5 pb-20 pt-4",
				children: /* @__PURE__ */ jsxs("div", {
					className: "mx-auto max-w-5xl",
					children: [
						/* @__PURE__ */ jsxs("h2", {
							className: "display mb-3 text-center text-3xl font-bold sm:text-4xl",
							children: ["How it works in ", city.name]
						}),
						/* @__PURE__ */ jsx("p", {
							className: "mx-auto mb-10 max-w-2xl text-center text-muted",
							children: SITE.shortDefinition
						}),
						/* @__PURE__ */ jsx("ol", {
							className: "grid gap-4 md:grid-cols-3",
							children: STEPS.map(({ n, icon: Icon, title, text, tone }) => /* @__PURE__ */ jsxs("li", {
								className: cn("flex min-h-64 flex-col rounded-3xl p-6", tone),
								children: [
									/* @__PURE__ */ jsx("span", {
										className: "grid size-8 place-items-center rounded-full bg-card text-xs font-bold",
										children: n
									}),
									/* @__PURE__ */ jsx("span", {
										className: "mt-6 grid size-14 place-items-center rounded-2xl bg-card shadow-soft",
										children: /* @__PURE__ */ jsx(Icon, { className: "size-6" })
									}),
									/* @__PURE__ */ jsx("h3", {
										className: "display-tight mt-auto pt-6 text-lg font-bold",
										children: title
									}),
									/* @__PURE__ */ jsx("p", {
										className: "mt-1.5 text-sm leading-relaxed text-muted",
										children: text
									})
								]
							}, n))
						})
					]
				})
			}),
			/* @__PURE__ */ jsx("section", {
				className: "px-5 pb-20",
				children: /* @__PURE__ */ jsxs("div", {
					className: "mx-auto max-w-5xl rounded-3xl border border-line bg-card p-6 sm:p-10",
					children: [
						/* @__PURE__ */ jsx("h2", {
							className: "display-tight mb-2 text-2xl font-bold sm:text-3xl",
							children: "Match on what matters for your training"
						}),
						/* @__PURE__ */ jsxs("p", {
							className: "mb-8 max-w-2xl text-muted",
							children: [
								"Everyone in ",
								city.name,
								" sets their own goal, level and style, so you meet people who actually train the way you do."
							]
						}),
						/* @__PURE__ */ jsxs("div", {
							className: "grid gap-8 sm:grid-cols-3",
							children: [
								/* @__PURE__ */ jsx(Chips, {
									title: "Goals",
									items: GOALS
								}),
								/* @__PURE__ */ jsx(Chips, {
									title: "Experience",
									items: EXPERIENCE
								}),
								/* @__PURE__ */ jsx(Chips, {
									title: "Workout styles",
									items: WORKOUTS
								})
							]
						})
					]
				})
			}),
			/* @__PURE__ */ jsx(FaqSection, {
				items: faq,
				heading: `Gym partners in ${city.name}: your questions`
			}),
			neighbours.length > 0 && /* @__PURE__ */ jsxs("section", {
				className: "px-5 pb-20 text-center",
				children: [/* @__PURE__ */ jsx("h2", {
					className: "display-tight mb-4 text-xl font-bold",
					children: "Also training nearby"
				}), /* @__PURE__ */ jsx("ul", {
					className: "flex flex-wrap justify-center gap-3",
					children: neighbours.map((n) => /* @__PURE__ */ jsx("li", { children: /* @__PURE__ */ jsxs(Link, {
						className: "rounded-full border border-line bg-card px-5 py-2.5 text-sm font-semibold transition hover:border-accent hover:text-accent",
						to: `/gym-buddy/${n.slug}`,
						children: ["Gym partner in ", n.name]
					}) }, n.slug))
				})]
			}),
			/* @__PURE__ */ jsxs("section", {
				className: "px-5 pb-28 text-center",
				children: [/* @__PURE__ */ jsxs("h2", {
					className: "display text-3xl font-black sm:text-5xl",
					children: [
						"Ready to stop training alone in ",
						city.name,
						"?"
					]
				}), /* @__PURE__ */ jsx("div", {
					className: "mt-8",
					children: /* @__PURE__ */ jsxs(Button, {
						to: "/register",
						size: "lg",
						children: ["Create your profile", /* @__PURE__ */ jsx(ArrowRight, { className: "size-4.5" })]
					})
				})]
			})
		] }),
		/* @__PURE__ */ jsx(SiteFooter, {})
	] });
}
// src/entry-server.jsx
function render(path) {
	return {
		app: renderToString(/* @__PURE__ */ jsx(Provider, {
			store,
			children: /* @__PURE__ */ jsx(StaticRouter, {
				location: path,
				children: /* @__PURE__ */ jsx(Routes, { children: /* @__PURE__ */ jsxs(Route, {
					element: /* @__PURE__ */ jsx(RootLayout, {}),
					children: [/* @__PURE__ */ jsx(Route, {
						path: "/",
						element: /* @__PURE__ */ jsx(Landing, {})
					}), /* @__PURE__ */ jsx(Route, {
						path: "gym-buddy/:city",
						element: /* @__PURE__ */ jsx(CityLanding, {})
					})]
				}) })
			})
		})),
		head: toHtml(getMeta(path))
	};
}
var shellHead = () => toHtml({
	path: "/",
	title: "GymBuddy",
	description: SITE.description,
	robots: "noindex, follow",
	jsonLd: null
});
export { AI_CRAWLERS, FAQ, FEATURES, PRIVATE_PREFIXES, PUBLIC_PATHS, SEO_CITIES, SITE, cityFaq, render, shellHead };
