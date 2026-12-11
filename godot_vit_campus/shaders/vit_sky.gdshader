shader_type sky;

uniform vec3 sun_dir = vec3(0.28, 0.85, 0.44);
uniform vec3 moon_dir = vec3(-0.30, 0.59, -0.75);
uniform vec3 sky_zenith : source_color = vec3(0.12, 0.42, 0.82);
uniform vec3 sky_mid : source_color = vec3(0.28, 0.60, 0.88);
uniform vec3 sky_horizon : source_color = vec3(0.55, 0.78, 0.96);
uniform vec3 ground_color : source_color = vec3(0.08, 0.12, 0.16);
uniform vec3 sun_color : source_color = vec3(1.0, 0.97, 0.90);
uniform float sun_strength = 1.0;
uniform float sun_size = 0.022;
uniform float moon_strength = 0.0;
uniform float star_strength = 0.0;
uniform float cloud_coverage = 0.12;
uniform vec3 cloud_dark_color : source_color = vec3(0.16, 0.20, 0.28);
uniform vec3 cloud_lit_color : source_color = vec3(0.98, 0.98, 1.0);
uniform float godray_strength = 0.0;
uniform float sky_time = 0.0;

float hash21(vec2 p) {
	p = fract(p * vec2(123.34, 456.21));
	p += dot(p, p + 45.32);
	return fract(p.x * p.y);
}

vec2 hash22(vec2 p) {
	vec3 p3 = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973));
	p3 += dot(p3, p3.yzx + 33.33);
	return fract((p3.xx + p3.yz) * p3.zy);
}

float noise2d(vec2 p) {
	vec2 i = floor(p);
	vec2 f = fract(p);
	vec2 u = f * f * (3.0 - 2.0 * f);
	float a = hash21(i);
	float b = hash21(i + vec2(1.0, 0.0));
	float c = hash21(i + vec2(0.0, 1.0));
	float d = hash21(i + vec2(1.0, 1.0));
	return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}

float fbm(vec2 p) {
	float v = 0.0;
	float a = 0.5;
	mat2 rot = mat2(vec2(0.80, 0.60), vec2(-0.60, 0.80));
	for (int i = 0; i < 4; i++) {
		v += a * noise2d(p);
		p = rot * p * 2.04 + vec2(17.1, 31.7);
		a *= 0.5;
	}
	return v;
}

vec2 cube_face_uv(vec3 d) {
	vec3 ad = abs(d);
	if (ad.y >= ad.x && ad.y >= ad.z) {
		return d.xz / max(ad.y, 0.001) + vec2(11.3, 27.9);
	} else if (ad.x >= ad.z) {
		return d.yz / max(ad.x, 0.001) + vec2(43.7 * sign(d.x), 19.1);
	}
	return d.xy / max(ad.z, 0.001) + vec2(71.5 * sign(d.z), 53.3);
}

float star_layer(vec2 uv, float scale, float threshold, float t) {
	vec2 gv = uv * scale;
	vec2 id = floor(gv);
	vec2 f = fract(gv) - 0.5;
	vec2 rnd = hash22(id);
	if (rnd.x < threshold) {
		return 0.0;
	}
	vec2 offset = (rnd - 0.5) * 0.65;
	float d = length(f - offset);
	float radius = mix(0.04, 0.11, fract(rnd.y * 17.3));
	float core = smoothstep(radius, radius * 0.12, d);
	float twinkle = 0.66 + 0.34 * sin(t * (1.8 + rnd.y * 3.4) + rnd.x * 62.8);
	return core * twinkle;
}

void sky() {
	vec3 dir = normalize(EYEDIR);
	vec3 sdir = normalize(sun_dir);
	vec3 mdir = normalize(moon_dir);
	float up = clamp(dir.y, 0.0, 1.0);

	// Crisp 3-stop atmospheric sky gradient
	float mid_w = pow(1.0 - up, 1.25);
	float hor_w = pow(1.0 - up, 3.2);
	vec3 sky_col = mix(sky_zenith, sky_mid, mid_w);
	sky_col = mix(sky_col, sky_horizon, hor_w);

	if (dir.y < 0.0) {
		sky_col = mix(sky_horizon, ground_color, smoothstep(0.0, -0.22, dir.y));
	}

	float horizon_mask = smoothstep(-0.04, 0.03, dir.y);
	float s_dot = max(dot(dir, sdir), 0.0);
	float s_ang = acos(clamp(dot(dir, sdir), -1.0, 1.0));

	// Solar forward glow & crisp sun disc
	if (sun_strength > 0.001) {
		sky_col += sun_color * pow(s_dot, 5.5) * 0.24 * sun_strength * smoothstep(-0.15, 0.15, dir.y);
		float s_disc = 1.0 - smoothstep(sun_size * 0.78, sun_size, s_ang);
		float s_corona = exp(-s_ang / max(sun_size * 4.2, 0.01)) * 0.42;
		sky_col += sun_color * (s_disc * 2.2 + s_corona) * sun_strength * horizon_mask;
	}

	// Authentic glowing crescent moon + soft cyan atmospheric halo
	float moon_disc_mask = 0.0;
	if (moon_strength > 0.001 && dot(dir, mdir) > 0.0) {
		vec3 ref_up = abs(mdir.y) > 0.95 ? vec3(1.0, 0.0, 0.0) : vec3(0.0, 1.0, 0.0);
		vec3 m_right = normalize(cross(ref_up, mdir));
		vec3 m_up = cross(mdir, m_right);
		vec2 m_uv = vec2(dot(dir, m_right), dot(dir, m_up));
		float d_main = length(m_uv);
		float r_moon = 0.025;
		float d_cut = length(m_uv - vec2(-0.011, 0.004));

		float full_disc = 1.0 - smoothstep(r_moon * 0.90, r_moon, d_main);
		float cut_disc = 1.0 - smoothstep(r_moon * 0.80, r_moon * 0.96, d_cut);
		float crescent = clamp(full_disc - cut_disc, 0.0, 1.0);
		float earthshine = full_disc * 0.16;
		moon_disc_mask = full_disc;

		float halo_tight = exp(-d_main * 22.0) * 0.45;
		float halo_wide = exp(-d_main * 5.2) * 0.16;
		vec3 moon_rgb = vec3(0.875, 0.965, 1.0); // #dff6ff
		vec3 halo_rgb = vec3(0.275, 0.722, 1.0); // #46b8ff
		sky_col += (moon_rgb * (crescent * 2.1 + earthshine) + halo_rgb * (halo_tight + halo_wide)) * moon_strength * horizon_mask;
	}

	// Dynamic layered FBM clouds (masked cleanly overhead)
	float cloud_alpha = 0.0;
	if (dir.y > 0.005 && cloud_coverage > 0.01) {
		float plane_scale = 1.0 / (dir.y + 0.09);
		vec2 cuv = dir.xz * plane_scale * 0.52 + vec2(sky_time * 0.011, sky_time * 0.004);
		float n1 = fbm(cuv);
		float n2 = fbm(cuv * 2.15 - vec2(sky_time * 0.016, 0.0));
		float density = n1 * 0.68 + n2 * 0.32;

		float low_th = 1.0 - cloud_coverage;
		cloud_alpha = smoothstep(low_th - 0.12, low_th + 0.28, density);
		cloud_alpha *= smoothstep(0.005, 0.13, dir.y);

		// Directional rim/underside illumination by Sun (Evening/Sunny) & Moon (Night)
		float sun_rim = pow(s_dot, 3.2) * smoothstep(low_th + 0.35, low_th - 0.06, density) * sun_strength;
		float sun_under = pow(s_dot, 6.0) * 0.85 * sun_strength;
		float moon_dot = max(dot(dir, mdir), 0.0);
		float moon_glow = (pow(moon_dot, 4.5) * 0.95 + pow(moon_dot, 1.8) * 0.22) * moon_strength;

		float lit_amt = clamp(0.18 + sun_rim * 0.95 + sun_under * 0.80 + moon_glow, 0.0, 1.0);
		vec3 c_col = mix(cloud_dark_color, cloud_lit_color, lit_amt);
		// Keep sunlit golden/orange cloud edges punchy
		c_col += cloud_lit_color * sun_rim * 0.45;
		sky_col = mix(sky_col, c_col, clamp(cloud_alpha * 0.92, 0.0, 0.94));
	}

	// Soft radial crepuscular god-rays fanning upward from the horizon sun (Evening/Golden)
	if (godray_strength > 0.005 && dir.y > 0.0 && dot(dir, sdir) > 0.15) {
		vec3 s_ref = abs(sdir.y) > 0.95 ? vec3(1.0, 0.0, 0.0) : vec3(0.0, 1.0, 0.0);
		vec3 s_right = normalize(cross(s_ref, sdir));
		vec3 s_up = cross(sdir, s_right);
		vec2 ray_p = vec2(dot(dir, s_right), dot(dir, s_up));
		float ray_ang = atan(ray_p.y, ray_p.x);
		float beams = pow(0.5 + 0.5 * sin(ray_ang * 14.0 + 0.7), 3.0) * 0.6 + pow(0.5 + 0.5 * cos(ray_ang * 23.0 - 1.2), 4.0) * 0.4;
		float ray_falloff = exp(-s_ang * 2.2) * smoothstep(-0.02, 0.35, ray_p.y);
		float ray_occ = 1.0 - cloud_alpha * 0.42;
		sky_col += mix(sun_color, sky_horizon, 0.35) * beams * ray_falloff * ray_occ * godray_strength * 0.55;
	}

	// Crisp multi-scale twinkling starfield (skip heavy cubemap pass)
	if (!AT_CUBEMAP_PASS && star_strength > 0.005 && dir.y > 0.03) {
		vec2 suv = cube_face_uv(dir);
		float s1 = star_layer(suv, 115.0, 0.972, TIME);
		float s2 = star_layer(suv + vec2(3.7, 9.1), 220.0, 0.960, TIME * 1.25) * 0.65;
		float stars = (s1 + s2) * smoothstep(0.03, 0.18, dir.y) * (1.0 - cloud_alpha * 0.92) * (1.0 - moon_disc_mask);
		vec3 star_tint = mix(vec3(0.82, 0.92, 1.0), vec3(1.0, 0.96, 0.88), hash21(floor(suv * 115.0)));
		sky_col += star_tint * stars * star_strength * 1.35;
	}

	COLOR = max(sky_col, vec3(0.0));
}
