let position = 0;

export const setPlaybackPosition = (ms: number) => {
	position = ms;
};

export const getPlaybackPosition = () => position;

export const SpotifyPlayer = {
	GetPosition: () => position,
	GetProgress: () => position,
	Seek: (ms: number) => {
		position = ms;
	},
	GetUri: () => "spotify:track:spicy-lyrics-renderer",
	GetId: () => "spicy-lyrics-renderer",
	GetDuration: () => 300_000,
	GetContentType: () => "track",
	IsPlaying: () => true,
	GetCover: () => "",
	Playbar: undefined,
};

export default SpotifyPlayer;
