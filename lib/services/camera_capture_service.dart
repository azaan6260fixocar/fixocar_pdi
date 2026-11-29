import 'dart:io';

import 'package:flutter/services.dart';
import 'package:image_picker/image_picker.dart';

class CameraCaptureResult {
  const CameraCaptureResult({
    this.path,
    this.errorMessage,
    this.cancelled = false,
  });

  final String? path;
  final String? errorMessage;
  final bool cancelled;

  bool get hasFile => path != null && path!.isNotEmpty;
}

/// Real device camera and video capture service backed by `image_picker`.
abstract final class CameraCaptureService {
  static final ImagePicker _picker = ImagePicker();

  /// Opens the rear camera to capture an inspection photo.
  static Future<CameraCaptureResult> capturePhotoFromCamera({
    int imageQuality = 85,
  }) async {
    try {
      final file = await _picker.pickImage(
        source: ImageSource.camera,
        preferredCameraDevice: CameraDevice.rear,
        imageQuality: imageQuality,
      );
      if (file == null) {
        return const CameraCaptureResult(cancelled: true);
      }
      return CameraCaptureResult(path: file.path);
    } on PlatformException catch (e) {
      return CameraCaptureResult(
        errorMessage: e.message ??
            'Camera access was denied or unavailable on this device.',
      );
    } catch (_) {
      return const CameraCaptureResult(
        errorMessage: 'Unable to open device camera. Check camera permissions.',
      );
    }
  }

  /// Opens the device gallery as a fallback when needed.
  static Future<CameraCaptureResult> pickPhotoFromGallery({
    int imageQuality = 85,
  }) async {
    try {
      final file = await _picker.pickImage(
        source: ImageSource.gallery,
        imageQuality: imageQuality,
      );
      if (file == null) {
        return const CameraCaptureResult(cancelled: true);
      }
      return CameraCaptureResult(path: file.path);
    } on PlatformException catch (e) {
      return CameraCaptureResult(
        errorMessage: e.message ?? 'Unable to access photo gallery.',
      );
    } catch (_) {
      return const CameraCaptureResult(
        errorMessage: 'Unable to pick photo from gallery.',
      );
    }
  }

  /// Opens the rear camera to record a short 5–10s panel walk-around clip.
  static Future<CameraCaptureResult> recordShortVideoFromCamera({
    Duration maxDuration = const Duration(seconds: 10),
  }) async {
    try {
      final file = await _picker.pickVideo(
        source: ImageSource.camera,
        preferredCameraDevice: CameraDevice.rear,
        maxDuration: maxDuration,
      );
      if (file == null) {
        return const CameraCaptureResult(cancelled: true);
      }
      return CameraCaptureResult(path: file.path);
    } on PlatformException catch (e) {
      return CameraCaptureResult(
        errorMessage: e.message ??
            'Video camera access was denied or unavailable on this device.',
      );
    } catch (_) {
      return const CameraCaptureResult(
        errorMessage: 'Unable to launch video camera.',
      );
    }
  }

  /// Returns true only when [path] points to an existing local image file on disk.
  static bool isExistingLocalFile(String? path) {
    if (path == null || path.trim().isEmpty) return false;
    final trimmed = path.trim();
    if (trimmed.startsWith('local://') ||
        trimmed.startsWith('http://') ||
        trimmed.startsWith('https://')) {
      return false;
    }
    try {
      return File(trimmed).existsSync();
    } catch (_) {
      return false;
    }
  }
}
