<h1 align="center">Jellyfin Web</h1>
<h3 align="center">Part of the <a href="https://jellyfin.org">Jellyfin Project</a></h3>

---

<p align="center">
<img alt="Logo Banner" src="https://raw.githubusercontent.com/jellyfin/jellyfin-ux/master/branding/SVG/banner-logo-solid.svg?sanitize=true"/>
<br/>
<br/>
<a href="https://github.com/jellyfin/jellyfin-web">
<img alt="GPL 2.0 License" src="https://img.shields.io/github/license/jellyfin/jellyfin-web.svg"/>
</a>
<a href="https://github.com/jellyfin/jellyfin-web/releases">
<img alt="Current Release" src="https://img.shields.io/github/release/jellyfin/jellyfin-web.svg"/>
</a>
<a href="https://translate.jellyfin.org/projects/jellyfin/jellyfin-web/?utm_source=widget">
<img src="https://translate.jellyfin.org/widgets/jellyfin/-/jellyfin-web/svg-badge.svg" alt="Translation Status"/>
</a>
<br/>
<a href="https://opencollective.com/jellyfin">
<img alt="Donate" src="https://img.shields.io/opencollective/all/jellyfin.svg?label=backers"/>
</a>
<a href="https://features.jellyfin.org">
<img alt="Feature Requests" src="https://img.shields.io/badge/fider-vote%20on%20features-success.svg"/>
</a>
<a href="https://matrix.to/#/+jellyfin:matrix.org">
<img alt="Chat on Matrix" src="https://img.shields.io/matrix/jellyfin:matrix.org.svg?logo=matrix"/>
</a>
<a href="https://www.reddit.com/r/jellyfin">
<img alt="Join our Subreddit" src="https://img.shields.io/badge/reddit-r%2Fjellyfin-%23FF5700.svg"/>
</a>
</p>

## About this fork

This is an unofficial fork of [jellyfin/jellyfin-web](https://github.com/jellyfin/jellyfin-web). It adds closed captions to live TV. It is based on Jellyfin Web 12.4.0, and the changes are on the `kekra/12.4` branch. It is made to be used with [kramerc/jellyfin](https://github.com/kramerc/jellyfin), which declares the captions in its live streams and publishes a Docker image containing both.

Please do not report problems with this fork to the Jellyfin project.

### Changes

- **Captions in the subtitle menu:** the CEA-608 captions embedded in live TV can be turned on and off like other subtitles.
- **Browser captions:** captions are placed where the broadcaster intended, and are shown on time instead of sometimes going missing.
- **iOS, iPadOS and macOS:** native playback keeps using the playlist that declares the captions, so the system player can offer them.
- **Desktop app:** a "CC" option is added for Jellyfin Media Player, which plays live TV with mpv. Only the first caption channel (CC1) is available there.
- **Subtitle preferences:** captions in the preferred subtitle language turn on automatically when the subtitle mode is "Always", and stay off in every other mode. A manual choice is kept while the same channel is played, until the preferences change. Changed preferences apply the next time a stream starts.

Swiftfin, including on tvOS, plays live TV but does not use this web client. Its player only offers the subtitle streams the server lists, which do not include these captions, so they are not expected to be available there (as of Swiftfin 1.7.2; not tested).

### Publishing a version

This repository does not publish anything itself. Push a tag such as `12.4.0-kekra6` here first, then push the same tag to `kramerc/jellyfin`, which builds the image.

## About Jellyfin Web

Jellyfin Web is the frontend used for most of the clients available for end users, such as desktop browsers, Android, and iOS. We welcome all contributions and pull requests! If you have a larger feature in mind please open an issue so we can discuss the implementation before you start. Translations can be improved very easily from our <a href="https://translate.jellyfin.org/projects/jellyfin/jellyfin-web">Weblate</a> instance. Look through the following graphic to see if your native language could use some work!

<a href="https://translate.jellyfin.org/engage/jellyfin/?utm_source=widget">
<img src="https://translate.jellyfin.org/widgets/jellyfin/-/jellyfin-web/multi-auto.svg" alt="Detailed Translation Status"/>
</a>

## Build Process

### Dependencies

- [Node.js](https://nodejs.org/en/download)
- npm (included in Node.js)

### Getting Started

1. Clone or download this repository.

   ```sh
   git clone https://github.com/jellyfin/jellyfin-web.git
   cd jellyfin-web
   ```

2. Install build dependencies in the project directory.

   ```sh
   npm install
   ```

3. Run the web client with webpack for local development.

   ```sh
   npm start
   ```

4. Build the client with sourcemaps available.

   ```sh
   npm run build:development
   ```

Review the [Contributing Guide](./CONTRIBUTING.md) for more information on our process and tech stack.
