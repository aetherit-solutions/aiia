# 14 lazy prompts for Claude Opus 5.6

We gave Claude Opus 5.6 fourteen jobs and very little help. Here are the exact prompts, the results, and the code it wrote.

**Watch the video:** [I gave Claude Opus 5.6 14 lazy prompts. It did all the work, and it's amazing](https://www.youtube.com/watch?v=MZybQxVL_U4)

<table>
<tr>
<td width="50%" valign="top"><a href="01-shooter-8-hours"><img src="01-shooter-8-hours/preview.jpg" alt="The 8-hour shooter"></a><br><b>1. <a href="01-shooter-8-hours">The 8-hour shooter</a></b><br>"The Ninth Firing": 6 missions, 5 guns, 7 kinds of enemies, a final boss and 2 endless arenas.</td>
<td width="50%" valign="top"><a href="02-city-amberline"><img src="02-city-amberline/preview.jpg" alt="Open-world city game"></a><br><b>2. <a href="02-city-amberline">Open-world city game</a></b><br>"Amberline": a city by the sea with cars, people, 6 story missions, an elevated train, day and night.</td>
</tr>
<tr>
<td width="50%" valign="top"><a href="03-city-45-minutes-more"><img src="03-city-45-minutes-more/preview.jpg" alt="The same city, 45 minutes later"></a><br><b>3. <a href="03-city-45-minutes-more">The same city, 45 minutes later</a></b><br>Boost, combos, 8 ramps, taxi shifts, more events, garage upgrades, roadblocks, rain and a 7th mission.</td>
<td width="50%" valign="top"><a href="04-city-azulera"><img src="04-city-azulera/preview.jpg" alt="City game with a detailed prompt"></a><br><b>4. <a href="04-city-azulera">City game with a detailed prompt</a></b><br>"Azulera": a seaside town at golden hour, with 7 odd jobs and 68 people.</td>
</tr>
<tr>
<td width="50%" valign="top"><a href="05-floor-plan-to-3d-house"><img src="05-floor-plan-to-3d-house/preview.jpg" alt="Floor plan to 3D house"></a><br><b>5. <a href="05-floor-plan-to-3d-house">Floor plan to 3D house</a></b><br>A furnished house you can walk through, by day or in the evening.</td>
<td width="50%" valign="top"><a href="06-paper-plane-threejs"><img src="06-paper-plane-threejs/preview.jpg" alt="Paper airplane, three.js"></a><br><b>6. <a href="06-paper-plane-threejs">Paper airplane, three.js</a></b><br>A 10-second film.</td>
</tr>
<tr>
<td width="50%" valign="top"><a href="07-paper-plane-blender"><img src="07-paper-plane-blender/preview.jpg" alt="Paper airplane, Blender"></a><br><b>7. <a href="07-paper-plane-blender">Paper airplane, Blender</a></b><br>The same 10-second film, made in Blender.</td>
<td width="50%" valign="top"><a href="08-dinosaur-short"><img src="08-dinosaur-short/preview.jpg" alt="YouTube Short"></a><br><b>8. <a href="08-dinosaur-short">YouTube Short</a></b><br>"Dinosaurs had 372 days in a year", 67 seconds. It is <a href="https://www.youtube.com/shorts/K5FtMDLFYBU">live on YouTube</a>.</td>
</tr>
<tr>
<td width="50%" valign="top"><a href="09-presentation"><img src="09-presentation/preview.jpg" alt="A presentation about the future of AI"></a><br><b>9. <a href="09-presentation">A presentation about the future of AI</a></b><br>"The last slow year": 20 slides around one world of 160,000 particles.</td>
<td width="50%" valign="top"><a href="10-3d-website"><img src="10-3d-website/preview.jpg" alt="A 3D website"></a><br><b>10. <a href="10-3d-website">A 3D website</a></b><br>A made-up construction company: you follow a steel beam up a tower as you scroll, from dawn to night.</td>
</tr>
<tr>
<td width="50%" valign="top"><a href="11-fabric-simulator"><img src="11-fabric-simulator/preview.jpg" alt="Fabric simulator"></a><br><b>11. <a href="11-fabric-simulator">Fabric simulator</a></b><br>9 fabrics, wind you can aim, and your own artwork on the cloth.</td>
<td width="50%" valign="top"><a href="12-coffee-shop-20-rounds"><img src="12-coffee-shop-20-rounds/preview.jpg" alt=""make it better", 20 times"></a><br><b>12. <a href="12-coffee-shop-20-rounds">"make it better", 20 times</a></b><br>An ugly coffee shop page that becomes a counter you can order from.</td>
</tr>
<tr>
<td width="50%" valign="top"><a href="13-hacker-news-videos"><img src="13-hacker-news-videos/preview.jpg" alt="YouTube without the algorithm"></a><br><b>13. <a href="13-hacker-news-videos">YouTube without the algorithm</a></b><br>"Seconded": the videos people recommend most in Hacker News comments.</td>
<td width="50%" valign="top"><a href="14-claude-terms"><img src="14-claude-terms/preview.jpg" alt="What did I agree to?"></a><br><b>14. <a href="14-claude-terms">What did I agree to?</a></b><br>13 surprising points in the contract you accept when you use Claude, with the exact words.</td>
</tr>
</table>

## How we ran it

- Model: Claude Opus 5.6 in Claude Code, effort set to high, a fresh start for every prompt.
- Machine: a small cloud computer with 4 processor cores and no graphics card. Up to four jobs shared it, so compare the work times loosely.
- Each prompt also came with a short setup note: which folder to work in, what the machine has, and to say how to open the result. For the games, the note or the prompt asked for something original.
- The code is as Claude left it. We only changed paths that pointed to our own computer, and removed test pictures and data we can't share.
